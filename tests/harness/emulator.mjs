// LOCAL TEST SERVER ONLY — NOT SUPABASE. Implements just the Auth, REST and Storage calls this
// app makes, on top of the real migrations in local Postgres, so database constraints and RLS
// are genuine. Auth, email delivery and the HTTP layers are imitations.
import crypto from 'node:crypto'
import http from 'node:http'
import pg from 'pg'

export const PORT = Number(process.env.EMULATOR_PORT || 54331)
const SECRET = 'local-test-secret'
pg.types.setTypeParser(1082, (v) => v)
const pool = new pg.Pool({ host: '/tmp', port: Number(process.env.PGPORT || 54329), user: 'postgres', database: 'shringaar_test' })
const mail = []
const refresh = new Map()
const codes = new Map()

const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url')
const hmac = (s) => crypto.createHmac('sha256', SECRET).update(s).digest('base64url')
const sign = (payload) => { const body = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(payload)}`; return `${body}.${hmac(body)}` }
const verify = (token = '') => {
  const [h, p, s] = token.split('.')
  if (!s || hmac(`${h}.${p}`) !== s) return null
  const data = JSON.parse(Buffer.from(p, 'base64url'))
  return data.exp > Date.now() / 1000 ? data : null
}
const hash = (pw) => crypto.createHash('sha256').update(pw).digest('hex')
const userJson = (u) => ({ id: u.id, aud: 'authenticated', role: 'authenticated', email: u.email, email_confirmed_at: u.email_confirmed_at, user_metadata: u.raw_user_meta_data, app_metadata: { provider: 'email' }, created_at: u.created_at })
function session(u) {
  const exp = Math.floor(Date.now() / 1000) + 3600
  const token = crypto.randomUUID()
  refresh.set(token, u.id)
  return { access_token: sign({ sub: u.id, role: 'authenticated', email: u.email, exp }), token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: token, user: userJson(u) }
}
const find = async (col, v) => (await pool.query(`select * from auth.users where ${col} = $1`, [v])).rows[0]
class Fail extends Error { constructor(status, message, code) { super(message); this.status = status; this.code = code } }

function sendMail(type, user, redirect, challenge) {
  const token = crypto.randomUUID()
  codes.set(token, { userId: user.id, type, challenge })
  mail.push({ type, email: user.email, link: `http://127.0.0.1:${PORT}/auth/v1/verify?token=${token}&redirect_to=${encodeURIComponent(redirect)}` })
}

async function auth(req, res, url, body, claims) {
  const path = url.pathname.slice('/auth/v1/'.length)
  const redirect = url.searchParams.get('redirect_to')
  if (path === 'signup') {
    if (await find('email', body.email)) throw new Fail(422, 'User already registered', 'user_already_exists')
    const u = (await pool.query('insert into auth.users (email,password_hash,raw_user_meta_data) values ($1,$2,$3) returning *', [body.email, hash(body.password), body.data ?? {}])).rows[0]
    sendMail('signup', u, redirect, body.code_challenge)
    return userJson(u)
  }
  if (path === 'token') {
    const grant = url.searchParams.get('grant_type')
    let u
    if (grant === 'password') {
      u = await find('email', body.email)
      if (!u || u.password_hash !== hash(body.password)) throw new Fail(400, 'Invalid login credentials', 'invalid_credentials')
      if (!u.email_confirmed_at) throw new Fail(400, 'Email not confirmed', 'email_not_confirmed')
    } else if (grant === 'refresh_token') {
      u = await find('id', refresh.get(body.refresh_token) ?? null)
    } else {
      const c = codes.get(body.auth_code)
      const expected = crypto.createHash('sha256').update(body.code_verifier ?? '').digest('base64url')
      if (c && (c.challenge === expected || c.challenge === body.code_verifier)) { u = await find('id', c.userId); codes.delete(body.auth_code) }
    }
    if (!u) throw new Fail(400, 'Invalid grant', 'bad_grant')
    return session(u)
  }
  if (path === 'verify') {
    const c = codes.get(url.searchParams.get('token'))
    if (!c) return redirectTo(res, `${redirect}?error=access_denied&error_description=Email+link+is+invalid+or+has+expired`)
    codes.delete(url.searchParams.get('token'))
    await pool.query('update auth.users set email_confirmed_at = coalesce(email_confirmed_at, now()) where id = $1', [c.userId])
    const code = crypto.randomUUID()
    codes.set(code, c)
    return redirectTo(res, `${redirect}?code=${code}`)
  }
  if (path === 'recover' || path === 'resend') {
    const u = await find('email', body.email)
    if (u) sendMail(path === 'recover' ? 'recovery' : 'signup', u, redirect, body.code_challenge)
    return {}
  }
  if (path === 'logout') return {}
  if (path === 'user') {
    if (!claims) throw new Fail(401, 'Not authenticated')
    if (req.method === 'PUT' && body.password) await pool.query('update auth.users set password_hash=$1 where id=$2', [hash(body.password), claims.sub])
    const u = await find('id', claims.sub)
    if (!u) throw new Fail(403, 'User not found')
    return userJson(u)
  }
  throw new Fail(404, `Unknown auth route ${path}`)
}
const redirectTo = (res, location) => { res.writeHead(303, { location }); res.end() }

/** Runs queries as the caller, so grants and RLS apply exactly as written in the migrations. */
async function asUser(claims, fn) {
  const db = await pool.connect()
  try {
    await db.query('begin')
    await db.query(`set local role ${claims ? 'authenticated' : 'anon'}`)
    await db.query("select set_config('request.jwt.claims', $1, true)", [claims ? JSON.stringify(claims) : ''])
    const out = await fn(db)
    await db.query('commit')
    return out
  } catch (e) {
    await db.query('rollback')
    throw e
  } finally {
    db.release()
  }
}

const ident = (s) => { if (!/^[a-z_][a-z0-9_]*$/.test(s)) throw new Fail(400, `Bad identifier ${s}`); return `"${s}"` }
const splitTop = (s) => {
  const out = []; let cur = '', quoted = false
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\' && quoted) { cur += s[i] + s[++i]; continue }
    if (s[i] === '"') quoted = !quoted
    if (s[i] === ',' && !quoted) { out.push(cur); cur = '' } else cur += s[i]
  }
  return [...out, cur]
}
function condition(col, expr, params) {
  const dot = expr.indexOf('.')
  const op = expr.slice(0, dot)
  let value = expr.slice(dot + 1)
  if (value.startsWith('"')) value = value.slice(1, -1).replace(/\\(.)/g, '$1')
  const ops = { eq: '=', gte: '>=', lte: '<=', ilike: 'ilike', cs: '@>' }
  if (!ops[op]) throw new Fail(400, `Unsupported operator ${op}`)
  params.push(op === 'ilike' ? value.replace(/\*/g, '%') : value)
  return `${ident(col)} ${ops[op]} $${params.length}`
}

async function rest(req, url, body, claims) {
  const target = url.pathname.slice('/rest/v1/'.length)
  if (target.startsWith('rpc/')) {
    const keys = Object.keys(body)
    const values = keys.map((k) => (body[k] && typeof body[k] === 'object' ? JSON.stringify(body[k]) : body[k]))
    return asUser(claims, async (db) => ({ data: (await db.query(`select public.${ident(target.slice(4))}(${keys.map((k, i) => `${ident(k)} => $${i + 1}`).join(',')}) as r`, values)).rows[0].r }))
  }
  const table = `public.${ident(target)}`
  const params = [], where = []
  let order = '', limit = '', columns = '*'
  for (const [k, v] of url.searchParams) {
    if (k === 'select') columns = v === '*' ? '*' : v.split(',').map(ident).join(',')
    else if (k === 'order') order = ' order by ' + v.split(',').map((o) => { const [c, d] = o.split('.'); return `${ident(c)} ${d === 'desc' ? 'desc' : 'asc'}` }).join(',')
    else if (k === 'limit' || k === 'offset') limit += ` ${k} ${Number(v)}`
    else if (k === 'columns') continue
    else if (k === 'or') where.push('(' + splitTop(v.slice(1, -1)).map((part) => { const d = part.indexOf('.'); return condition(part.slice(0, d), part.slice(d + 1), params) }).join(' or ') + ')')
    else where.push(condition(k, v, params))
  }
  const filter = where.length ? ` where ${where.join(' and ')}` : ''
  return asUser(claims, async (db) => {
    let rows, total
    if (req.method === 'GET' || req.method === 'HEAD') {
      if (/count=exact/.test(req.headers.prefer ?? '')) total = Number((await db.query(`select count(*) from ${table}${filter}`, params)).rows[0].count)
      rows = (await db.query(`select coalesce(json_agg(t), '[]') as r from (select ${columns} from ${table}${filter}${order}${limit}) t`, params)).rows[0].r
    } else {
      let sql
      if (req.method === 'POST') {
        const cols = Object.keys(body).map(ident).join(',')
        params.push(JSON.stringify(body))
        sql = `insert into ${table} (${cols}) select ${cols} from json_populate_record(null::${table}, $${params.length})`
      } else if (req.method === 'PATCH') {
        const cols = Object.keys(body).map(ident).join(',')
        params.push(JSON.stringify(body))
        sql = `update ${table} set (${cols}) = (select ${cols} from json_populate_record(null::${table}, $${params.length}))${filter}`
        if (Object.keys(body).length === 1) { const c = ident(Object.keys(body)[0]); sql = `update ${table} set ${c} = (select ${c} from json_populate_record(null::${table}, $${params.length}))${filter}` }
      } else sql = `delete from ${table}${filter}`
      if (/return=representation/.test(req.headers.prefer ?? '')) {
        rows = (await db.query(`with t as (${sql} returning *) select coalesce(json_agg(t), '[]') as r from t`, params)).rows[0].r
      } else { await db.query(sql, params); rows = null }
    }
    if ((req.headers.accept ?? '').includes('vnd.pgrst.object')) {
      if (rows?.length !== 1) throw new Fail(406, 'JSON object requested, multiple (or no) rows returned', 'PGRST116')
      return { data: rows[0] }
    }
    return { data: rows, range: total === undefined ? null : `0-${Math.max((rows?.length ?? 1) - 1, 0)}/${total}` }
  })
}

async function storage(req, url, raw, claims) {
  const parts = decodeURIComponent(url.pathname.slice('/storage/v1/object/'.length)).split('/')
  const json = () => JSON.parse(raw.toString() || '{}')
  if (parts[0] === 'sign' && req.method === 'GET') {
    const token = verify(url.searchParams.get('token'))
    const key = parts.slice(1).join('/')
    if (!token || token.key !== key) throw new Fail(400, 'Invalid or expired signature')
    const row = (await pool.query('select content, mime from storage.objects where bucket_id=$1 and name=$2', [parts[1], parts.slice(2).join('/')])).rows[0]
    if (!row) throw new Fail(404, 'Object not found')
    return { binary: row.content, type: row.mime }
  }
  if (parts[0] === 'sign') {
    const { paths, expiresIn } = json()
    const bucket = parts[1]
    const visible = await asUser(claims, async (db) => (await db.query('select name from storage.objects where bucket_id=$1 and name = any($2)', [bucket, paths])).rows.map((r) => r.name))
    return { data: paths.map((p) => visible.includes(p)
      ? { path: p, error: null, signedURL: `/object/sign/${bucket}/${p}?token=${sign({ key: `${bucket}/${p}`, exp: Math.floor(Date.now() / 1000) + expiresIn })}` }
      : { path: p, error: 'Either the object does not exist or you do not have access to it', signedURL: null }) }
  }
  if (parts[0] === 'list') {
    const { prefix } = json()
    return asUser(claims, async (db) => ({ data: (await db.query("select split_part(name,'/',2) as name from storage.objects where bucket_id=$1 and name like $2 limit 100", [parts[1], `${prefix}/%`])).rows }))
  }
  const [bucket, ...rest_] = parts
  if (req.method === 'POST') {
    const b = (await pool.query('select * from storage.buckets where id=$1', [bucket])).rows[0]
    const type = req.headers['content-type']
    if (!b) throw new Fail(404, 'Bucket not found')
    if (raw.length > Number(b.file_size_limit)) throw new Fail(413, 'The object exceeded the maximum allowed size')
    if (!b.allowed_mime_types.includes(type)) throw new Fail(415, `mime type ${type} is not supported`)
    await asUser(claims, (db) => db.query('insert into storage.objects (bucket_id,name,content,mime) values ($1,$2,$3,$4)', [bucket, rest_.join('/'), raw, type]))
    return { data: { Key: `${bucket}/${rest_.join('/')}` } }
  }
  if (req.method === 'DELETE') {
    const { prefixes } = json()
    return asUser(claims, async (db) => ({ data: (await db.query('delete from storage.objects where bucket_id=$1 and name = any($2) returning name', [bucket, prefixes])).rows }))
  }
  throw new Fail(404, 'Unknown storage route')
}

export function start() {
  const server = http.createServer(async (req, res) => {
    res.setHeader('access-control-allow-origin', '*')
    res.setHeader('access-control-allow-headers', '*')
    res.setHeader('access-control-allow-methods', 'GET,POST,PUT,PATCH,DELETE,HEAD,OPTIONS')
    res.setHeader('access-control-expose-headers', 'content-range')
    if (req.method === 'OPTIONS') return res.end()
    const send = (status, data, headers = {}) => { res.writeHead(status, { 'content-type': 'application/json', ...headers }); res.end(JSON.stringify(data)) }
    try {
      const url = new URL(req.url, 'http://x')
      const chunks = []
      for await (const c of req) chunks.push(c)
      const raw = Buffer.concat(chunks)
      if (url.pathname === '/__mail') return send(200, mail.filter((m) => m.email === url.searchParams.get('email')))
      const claims = verify((req.headers.authorization ?? '').replace('Bearer ', ''))
      if (url.pathname.startsWith('/storage/')) {
        const out = await storage(req, url, raw, claims)
        if (out.binary) { res.writeHead(200, { 'content-type': out.type }); return res.end(out.binary) }
        return send(200, out.data)
      }
      const body = raw.length ? JSON.parse(raw) : {}
      if (url.pathname.startsWith('/auth/')) { const out = await auth(req, res, url, body, claims); return res.writableEnded ? undefined : send(200, out) }
      const out = await rest(req, url, body, claims)
      send(200, out.data, out.range ? { 'content-range': out.range } : {})
    } catch (e) {
      const status = e.status ?? (e.code === '42501' ? 403 : e.code === '23505' ? 409 : 400)
      if (process.env.EMULATOR_LOG) console.error(req.method, req.url, e.message)
      send(status, { code: e.code, error_code: e.code, message: e.message, msg: e.message })
    }
  })
  return new Promise((resolve) => server.listen(PORT, '127.0.0.1', () => resolve({ close: () => { server.closeAllConnections(); server.close(); return pool.end() } })))
}
