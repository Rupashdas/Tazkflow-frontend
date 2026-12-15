<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from 'reka-ui'
import MembersTab from './MembersTab.vue'
import InvitationsTab from './InvitationsTab.vue'
import { useInvitations } from './queries'
import { membersCopy } from './copy'

const copy = membersCopy.screen
const route = useRoute()
const router = useRouter()
const { data: invitations } = useInvitations()

// The open tab lives in the URL, so a reload or a shared link keeps it.
const tab = computed({
	get: () => (route.query.tab === 'invitations' ? 'invitations' : 'members'),
	set: (value) => router.replace({ query: { ...route.query, tab: value === 'members' ? undefined : value } }),
})

const tabClass =
	'-mb-px flex h-12 items-center gap-2 border-b-2 border-transparent px-1 text-[15px] text-secondary hover:text-text data-[state=active]:border-accent data-[state=active]:font-semibold data-[state=active]:text-text'
</script>

<template>
	<div>
		<p class="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted">{{ copy.overline }}</p>
		<h1 class="mt-2.5 text-[28px] font-bold tracking-[-0.02em] text-text">{{ copy.title }}</h1>
		<p class="mt-2 text-secondary">{{ copy.subtitle }}</p>

		<TabsRoot v-model="tab" class="mt-8">
			<TabsList class="mb-6 flex gap-7 border-b border-border">
				<TabsTrigger value="members" :class="tabClass">{{ copy.membersTab }}</TabsTrigger>
				<TabsTrigger value="invitations" :class="tabClass">
					{{ copy.invitationsTab }}
					<span v-if="invitations?.length" class="rounded-chip bg-surface-subtle px-2 text-[14px] font-semibold text-secondary">
						{{ invitations.length }}
					</span>
				</TabsTrigger>
			</TabsList>

			<TabsContent value="members"><MembersTab /></TabsContent>
			<TabsContent value="invitations"><InvitationsTab /></TabsContent>
		</TabsRoot>
	</div>
</template>
