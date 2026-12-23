<script setup>
import { computed, ref } from 'vue'
import { useMutation, useQueryClient } from '@tanstack/vue-query'
import Button from '@/ui/Button.vue'
import { Mail } from 'lucide-vue-next'
import { roleTone } from '@/features/roles/tone'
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
		formatDate(invitation.expires_at, auth.user?.preferences),
	)
</script>

<template>
	<div>
		<div v-if="isPending" class="space-y-2">
			<div v-for="n in 2" :key="n" class="h-16 animate-pulse rounded-card bg-surface-subtle" />
		</div>

		<div v-else-if="isError" class="rounded-card border border-border bg-surface p-8">
			<h2 class="text-[20px] font-extrabold text-text">{{ copy.errorTitle }}</h2>
			<button class="mt-4 text-[15px] font-bold text-accent-text" @click="refetch()">{{ copy.retry }}</button>
		</div>

		<p v-else-if="invitations.length === 0" class="rounded-card bg-surface-raised p-10 text-center text-secondary">
			{{ copy.empty }}
		</p>

		<!-- @container: a row breaks into two lines when the list itself is narrow. -->
		<ul v-else class="@container">
			<li
				v-for="invitation in invitations"
				:key="invitation.id"
				class="flex min-h-16 flex-wrap items-center gap-x-4 gap-y-1 rounded-card px-3.5 py-2 hover:bg-row-hover"
			>
				<div class="flex min-w-0 flex-1 items-center gap-3.5 @max-2xl:basis-full">
					<span class="flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-border-strong text-muted">
						<Mail class="size-[17px]" aria-hidden="true" />
					</span>
					<span class="min-w-0">
						<span class="block truncate text-[15px] font-bold text-text">{{ invitation.email }}</span>
						<span class="block truncate text-[13px] text-muted">{{ copy.invitedBy.replace('{name}', invitation.invited_by.name) }}</span>
					</span>
				</div>

				<span class="w-[136px] shrink-0 @max-2xl:ml-[54px] @max-2xl:w-auto">
					<span
						v-if="invitation.role"
						class="inline-flex h-8 max-w-full items-center rounded-chip px-3 text-[13px] font-extrabold"
						:class="[roleTone(invitation.role).bg, roleTone(invitation.role).fg]"
					>
						<span class="truncate">{{ invitation.role.label }}</span>
					</span>
				</span>

				<!-- The word says the state; colour only backs it up. -->
				<span class="w-[160px] shrink-0 @max-2xl:w-auto">
					<span
						class="block text-[13px] font-bold"
						:class="invitation.status === 'expired' ? 'text-danger-text' : 'text-secondary'"
					>
						{{ invitation.status === 'expired' ? copy.expired : copy.pending }}
					</span>
					<span class="block text-[13px] text-muted">{{ when(invitation) }}</span>
				</span>

				<div class="flex shrink-0 justify-end gap-1 @max-2xl:flex-1">
					<Button
						v-if="can('members.invite')"
						variant="secondary"
						class="!h-9 !px-3.5 !text-[14px]"
						:aria-label="fill(copy.resendTo, { email: invitation.email })"
						:loading="resending && resendingOne?.id === invitation.id"
						@click="resend(invitation)"
					>
						{{ copy.resend }}
					</Button>
					<Button
						v-if="can('members.invite') && grantable(invitation.role)"
						variant="ghost"
						class="!h-9 !px-3.5 !text-[14px] !text-danger-text hover:!bg-danger-soft"
						:aria-label="fill(copy.cancelTo, { email: invitation.email })"
						@click="askCancel(invitation)"
					>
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
