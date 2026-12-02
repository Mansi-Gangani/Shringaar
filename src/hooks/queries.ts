import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import * as outfits from '@/services/outfit.service'
import * as planner from '@/services/planner.service'
import * as profiles from '@/services/profile.service'
import { signedUrl, type Bucket } from '@/services/storage.service'
import * as wardrobe from '@/services/wardrobe.service'
import { useUserId } from '@/store/auth.store'
import { PAGE_SIZE } from '@/constants/wardrobe'
import { errorMessage } from '@/utils/errors'

// Every key starts with the user id so one account can never see another's cache.
export const useItemPages = (filters: wardrobe.WardrobeFilters) => {
  const uid = useUserId()
  return useInfiniteQuery({
    queryKey: [uid, 'items', 'page', filters],
    queryFn: ({ pageParam }) => wardrobe.listItems(filters, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last, all) => (all.length * PAGE_SIZE < last.total ? all.length : undefined),
    placeholderData: keepPreviousData,
  })
}
export const useAllItems = () => { const uid = useUserId(); return useQuery({ queryKey: [uid, 'items', 'all'], queryFn: wardrobe.listAllItems }) }
export const useItem = (id: string) => { const uid = useUserId(); return useQuery({ queryKey: [uid, 'items', id], queryFn: () => wardrobe.getItem(id) }) }
export const useOutfits = () => { const uid = useUserId(); return useQuery({ queryKey: [uid, 'outfits', 'all'], queryFn: outfits.listOutfits }) }
export const useOutfit = (id: string | null) => {
  const uid = useUserId()
  return useQuery({ queryKey: [uid, 'outfits', id], queryFn: () => outfits.getOutfit(id!), enabled: !!id })
}
export const usePlanner = (from: string, to: string) => {
  const uid = useUserId()
  return useQuery({ queryKey: [uid, 'planner', from, to], queryFn: () => planner.listEntries(from, to), placeholderData: keepPreviousData })
}
export const useWearLogs = () => { const uid = useUserId(); return useQuery({ queryKey: [uid, 'wear', 'logs'], queryFn: planner.listWearLogs }) }
export const useProfile = () => { const uid = useUserId(); return useQuery({ queryKey: [uid, 'profile'], queryFn: () => profiles.getProfile(uid), enabled: !!uid }) }
export const usePreferences = () => { const uid = useUserId(); return useQuery({ queryKey: [uid, 'preferences'], queryFn: () => profiles.getPreferences(uid), enabled: !!uid }) }
export const useSignedUrl = (bucket: Bucket, path: string | null | undefined) =>
  useQuery({
    queryKey: ['signed', bucket, path],
    queryFn: () => signedUrl(bucket, path!),
    enabled: !!path,
    staleTime: 50 * 60_000, gcTime: 55 * 60_000, refetchInterval: 50 * 60_000, retry: 1,
  })

/** Mutation with consistent toasts; refreshes the listed data groups afterwards. */
export function useAction<TVars, TResult>(
  fn: (vars: TVars) => Promise<TResult>,
  opts: { success?: string; refresh: ('items' | 'outfits' | 'planner' | 'wear' | 'profile' | 'preferences')[]; onDone?: (r: TResult, v: TVars) => void },
) {
  const client = useQueryClient()
  const uid = useUserId()
  return useMutation({
    mutationFn: fn,
    onSuccess: async (result, vars) => {
      await Promise.all(opts.refresh.map((k) => client.invalidateQueries({ queryKey: [uid, k] })))
      if (opts.success) toast.success(opts.success)
      opts.onDone?.(result, vars)
    },
    onError: (e) => toast.error(errorMessage(e)),
  })
}
