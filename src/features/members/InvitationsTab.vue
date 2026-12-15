<script setup>
import { formatDate } from '@/lib/intl'
import { useAuthStore } from '@/stores/useAuthStore'
import { useInvitations } from './queries'
import { membersCopy } from './copy'

const copy = membersCopy.invitations
const auth = useAuthStore()
const { data: invitations, isPending, isError, refetch } = useInvitations()

const when = (invitation) =>
	(invitation.status === 'expired' ? copy.expiredOn : copy.expires).replace(
		'{date}',
		formatDate(invitation.expires_at, auth.user.preferences),
	)
</script>

<template>
	<div>
		<div v-if="isPending" class="space-y-2">
			<div v-for="n in 2" :key="n" class="h-[72px] animate-pulse rounded-card bg-surface-subtle" />
		</div>

		<div v-else-if="isError" class="rounded-card border border-border bg-surface p-8 shadow-card">
			<h2 class="text-[20px] font-semibold text-text">{{ copy.errorTitle }}</h2>
			<button class="mt-4 text-[15px] font-semibold text-accent-text" @click="refetch()">{{ copy.retry }}</button>
		</div>

		<p
			v-else-if="invitations.length === 0"
			class="rounded-card border border-border bg-surface p-8 text-center text-secondary shadow-card"
		>
			{{ copy.empty }}
		</p>

		<ul v-else class="divide-y divide-divider rounded-card border border-border bg-surface shadow-card">
			<li v-for="invitation in invitations" :key="invitation.id" class="flex min-h-[72px] items-center gap-4 px-5 py-3">
				<div class="min-w-0 flex-1">
					<p class="truncate text-[15px] font-semibold text-text">{{ invitation.email }}</p>
					<p class="truncate text-[14px] text-muted">{{ copy.invitedBy.replace('{name}', invitation.invited_by.name) }}</p>
				</div>

				<span class="w-[180px] shrink-0 truncate text-[15px] text-secondary">{{ invitation.role?.label }}</span>

				<span class="w-[120px] shrink-0">
					<span
						class="rounded-chip px-2 py-1 text-[14px] font-medium"
						:class="invitation.status === 'expired' ? 'bg-warning-soft text-warning-text' : 'bg-accent-soft text-accent-soft-text'"
					>
						{{ invitation.status === 'expired' ? copy.expired : copy.pending }}
					</span>
				</span>

				<span class="w-[150px] shrink-0 text-[14px] text-muted">{{ when(invitation) }}</span>
			</li>
		</ul>
	</div>
</template>
