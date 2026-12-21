<script setup>
import { computed, ref } from 'vue'
import { useMutation, useQueryClient } from '@tanstack/vue-query'
import Button from '@/ui/Button.vue'
import ConfirmDialog from '@/ui/ConfirmDialog.vue'
import { api, endsSession, errorMessage } from '@/lib/api'
import { fill } from '@/lib/fill'
import { formatDate } from '@/lib/intl'
import { toast } from '@/lib/toast'
import { useAuthStore } from '@/stores/useAuthStore'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import { useCan } from '@/features/workspaces/useCan'
import { useGrantableRoles } from '@/features/roles/useGrantableRoles'
import { useInvitations } from './queries'
import { membersCopy } from './copy'

const copy = membersCopy.invitations
const auth = useAuthStore()
const workspace = useWorkspaceStore()
const queryClient = useQueryClient()
const { can } = useCan()
const { grantable } = useGrantableRoles()
const { data: invitations, isPending, isError, refetch } = useInvitations()

const invitationsKey = () => ['workspace', workspace.slug, 'invitations']

const {
	mutate: resend,
	isPending: resending,
	variables: resendingOne,
} = useMutation({
	mutationFn: (invitation) => api.post(`/api/invitations/${invitation.id}/resend`),
	onSuccess: (_, invitation) => toast(fill(copy.resent, { email: invitation.email })),
	onError: (error) => {
		if (!endsSession(error)) toast(errorMessage(error, copy.resendFailed), 'error')
	},
	// A resend gives an expired invitation a new expiry date.
	onSettled: () => queryClient.invalidateQueries({ queryKey: invitationsKey() }),
})

const cancelling = ref(null) // the invitation the dialog asks about
const cancelError = ref('')

const cancelOpen = computed({
	get: () => cancelling.value !== null,
	set: (open) => {
		// Stays open until the answer comes, so the answer lands on this dialog
		// and not on one opened for another invitation meanwhile.
		if (!open && !cancellingNow.value) cancelling.value = null
	},
})

function askCancel(invitation) {
	cancelError.value = ''
	cancelling.value = invitation
	cancelled = false
}

// Once the invitation is cancelled its row, and the button the dialog came from,
// goes away. Focus then goes to the Pending invitations tab instead of the page.
let cancelled = false
const cancelReturnFocus = () => (cancelled ? document.querySelector('[role="tab"][aria-selected="true"]') : null)

/** Whether the dialog still asks about this invitation. */
const asksAbout = (invitation) => cancelling.value?.id === invitation.id

const { mutate: cancelInvitation, isPending: cancellingNow } = useMutation({
	mutationFn: (invitation) => api.delete(`/api/invitations/${invitation.id}`),
	onSuccess: (_, invitation) => {
		toast(fill(copy.cancelled, { email: invitation.email }))
		if (asksAbout(invitation)) {
			cancelled = true
			cancelling.value = null
		}
	},
	onError: (error, invitation) => {
		// Shown in the dialog, which is still open, next to the button they pressed.
		if (!endsSession(error) && asksAbout(invitation)) cancelError.value = errorMessage(error, copy.cancelFailed)
	},
	onSettled: () => queryClient.invalidateQueries({ queryKey: invitationsKey() }),
})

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

		<!-- @container: a row breaks into two lines when the list itself is narrow, on a phone or beside two sidebars. -->
		<ul v-else class="@container divide-y divide-divider rounded-card border border-border bg-surface shadow-card">
			<li
				v-for="invitation in invitations"
				:key="invitation.id"
				class="flex min-h-[72px] flex-wrap items-center gap-4 px-5 py-3 @max-2xl:gap-y-2"
			>
				<div class="min-w-0 flex-1 @max-2xl:basis-full">
					<p class="truncate text-[15px] font-semibold text-text">{{ invitation.email }}</p>
					<p class="truncate text-[14px] text-muted">{{ copy.invitedBy.replace('{name}', invitation.invited_by.name) }}</p>
				</div>

				<span class="w-[180px] shrink-0 truncate text-[15px] text-secondary @max-2xl:w-auto">{{ invitation.role?.label }}</span>

				<span class="w-[120px] shrink-0 @max-2xl:w-auto">
					<span
						class="rounded-chip px-2 py-1 text-[14px] font-medium"
						:class="invitation.status === 'expired' ? 'bg-warning-soft text-warning-text' : 'bg-accent-soft text-accent-soft-text'"
					>
						{{ invitation.status === 'expired' ? copy.expired : copy.pending }}
					</span>
				</span>

				<span class="w-[150px] shrink-0 text-[14px] text-muted @max-2xl:hidden">{{ when(invitation) }}</span>

				<div class="flex w-[200px] shrink-0 justify-end gap-1 @max-2xl:w-auto @max-2xl:flex-1">
					<Button
						v-if="can('members.invite')"
						variant="ghost"
						:loading="resending && resendingOne?.id === invitation.id"
						@click="resend(invitation)"
					>
						{{ copy.resend }}
					</Button>
					<Button v-if="can('members.invite') && grantable(invitation.role)" variant="ghost" @click="askCancel(invitation)">
						{{ copy.cancel }}
					</Button>
				</div>
			</li>
		</ul>

		<ConfirmDialog
			v-model:open="cancelOpen"
			:title="fill(copy.cancelTitle, { email: cancelling?.email ?? '' })"
			:body="copy.cancelBody"
			:confirm-label="copy.cancelConfirm"
			:cancel-label="copy.keep"
			:close-label="copy.close"
			:loading="cancellingNow"
			:error="cancelError"
			:return-focus="cancelReturnFocus"
			@confirm="cancelInvitation(cancelling)"
		/>
	</div>
</template>
