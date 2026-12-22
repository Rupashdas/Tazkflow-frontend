import { useQuery } from '@tanstack/vue-query'
import { api } from '@/lib/api'

/** Invitations waiting for the signed-in person's address, from any workspace. */
export function useMyInvitations() {
	return useQuery({
		queryKey: ['my-invitations'],
		// Joining or leaving changes the answer, and someone may have just invited them.
		refetchOnMount: 'always',
		queryFn: async () => {
			const { data } = await api.get('/api/my-invitations')
			return data.data
		},
	})
}
