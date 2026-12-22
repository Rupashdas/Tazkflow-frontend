<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from 'reka-ui'
import { Check, UserPlus } from 'lucide-vue-next'
import Button from '@/ui/Button.vue'
import { fill } from '@/lib/fill'
import { useCan } from '@/features/workspaces/useCan'
import { useRoles } from '@/features/roles/queries'
import { roleTone } from '@/features/roles/tone'
import MembersTab from './MembersTab.vue'
import InvitationsTab from './InvitationsTab.vue'
import InviteDialog from './InviteDialog.vue'
import { useInvitations } from './queries'
import { membersCopy } from './copy'

const copy = membersCopy.screen
const inviteCopy = membersCopy.inviteDialog
const route = useRoute()
const router = useRouter()
const { data: invitations } = useInvitations()
const { can } = useCan()
const { data: roles } = useRoles()
const inviteOpen = ref(false)

// Focus goes back to this button when the dialog closes, also when Ctrl K opened it.
const inviteButton = ref(null)
const focusInviteButton = () => inviteButton.value?.$el

// The open tab lives in the URL, so a reload or a shared link keeps it.
const tab = computed({
	get: () => (route.query.tab === 'invitations' ? 'invitations' : 'members'),
	set: (value) => router.replace({ query: { ...route.query, tab: value === 'members' ? undefined : value } }),
})

// Ctrl K's "Invite people" opens this page with ?invite=1.
watch(
	() => route.query.invite,
	(invite) => {
		if (!invite) return
		if (can('members.invite')) inviteOpen.value = true
		router.replace({ query: { ...route.query, invite: undefined } })
	},
	{ immediate: true },
)

// A role block filters the list by that role; pressing it again clears the filter.
const activeRole = computed(() => route.query.role ?? null)
const tiles = computed(() =>
	(roles.value ?? []).map((role) => ({
		...role,
		tone: roleTone(role),
		pressed: activeRole.value === String(role.id),
		hint: role.is_admin ? copy.canDoEverything : fill(copy.permissions, { count: role.capabilities.length }),
	})),
)

function pickRole(role) {
	const id = String(role.id)
	router.replace({ query: { ...route.query, tab: undefined, member: undefined, role: activeRole.value === id ? undefined : id } })
}

const tabClass =
	'flex h-9 items-center gap-2 rounded-[9px] px-3.5 text-[14px] font-bold text-secondary hover:text-text data-[state=active]:bg-surface data-[state=active]:text-text data-[state=active]:shadow-[0_1px_2px_rgb(16_25_53/0.12)]'
</script>

<template>
	<div>
		<div class="flex items-end justify-between gap-5 @max-xl:flex-col @max-xl:items-start">
			<div>
				<h1 class="text-[40px] leading-[1.05] font-extrabold tracking-[-0.035em] text-text max-md:text-[30px]">
					{{ copy.title }}
				</h1>
				<p class="mt-2 text-secondary">{{ copy.subtitle }}</p>
			</div>
			<Button v-if="can('members.invite')" ref="inviteButton" @click="inviteOpen = true">
				<UserPlus class="size-[18px]" aria-hidden="true" />
				{{ inviteCopy.open }}
			</Button>
		</div>

		<div
			v-if="tiles.length"
			class="mt-7 grid grid-cols-[repeat(auto-fit,minmax(min(140px,100%),1fr))] gap-3"
			role="group"
			:aria-label="copy.filterByRole"
		>
			<button
				v-for="tile in tiles"
				:key="tile.id"
				type="button"
				:aria-pressed="tile.pressed"
				class="relative rounded-card p-4 pb-3.5 text-left transition-[filter] hover:brightness-[0.97]"
				:class="[tile.tone.bg, tile.tone.fg, tile.pressed ? `ring-2 ring-inset ${tile.tone.ring}` : '']"
				@click="pickRole(tile)"
			>
				<span class="block text-[32px] leading-none font-extrabold tracking-[-0.03em]">{{ tile.members_count }}</span>
				<span class="mt-2 block truncate font-extrabold">{{ tile.label }}</span>
				<span class="block truncate text-[13px] font-medium">{{ tile.hint }}</span>
				<span
					v-if="tile.pressed"
					class="absolute top-3 right-3 flex size-[22px] items-center justify-center rounded-full text-surface"
					:class="tile.tone.solid"
					aria-hidden="true"
				>
					<Check class="size-3.5" stroke-width="3" />
				</span>
			</button>
		</div>

		<TabsRoot v-model="tab" class="mt-7">
			<TabsList class="mb-4 inline-flex rounded-control bg-surface-subtle p-1">
				<TabsTrigger value="members" :class="tabClass">{{ copy.membersTab }}</TabsTrigger>
				<TabsTrigger value="invitations" :class="tabClass">
					{{ copy.invitationsTab }}
					<span v-if="invitations?.length" class="text-muted">{{ invitations.length }}</span>
				</TabsTrigger>
			</TabsList>

			<!-- A panel is a Tab stop only when it holds nothing else to stop at. -->
			<TabsContent value="members" tabindex="-1"><MembersTab /></TabsContent>
			<TabsContent value="invitations" :tabindex="invitations?.length ? -1 : 0"><InvitationsTab /></TabsContent>
		</TabsRoot>

		<InviteDialog v-model:open="inviteOpen" :return-focus="focusInviteButton" @sent="tab = 'invitations'" />
	</div>
</template>
