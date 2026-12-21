<script setup>
import { ref } from 'vue'
import { Plus } from 'lucide-vue-next'
import Button from '@/ui/Button.vue'
import { fill } from '@/lib/fill'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import { useCan } from '@/features/workspaces/useCan'
import NewRoleDialog from './NewRoleDialog.vue'
import { useRoles } from './queries'
import { rolesCopy } from './copy'

const copy = rolesCopy.list
const createCopy = rolesCopy.create
const workspace = useWorkspaceStore()
const { can } = useCan()
const createOpen = ref(false)
const { data: roles, isPending, isError, refetch } = useRoles()

const count = (n, one, many) => (n === 1 ? one : fill(many, { count: n }))
const permissions = (role) =>
	role.is_admin ? copy.allPermissions : count(role.capabilities.length, copy.onePermission, copy.permissions)
</script>

<template>
	<div class="max-w-[720px]">
		<div class="flex items-start justify-between gap-4 @max-xl:flex-col">
			<div>
				<p class="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted">{{ copy.overline }}</p>
				<h1 class="mt-2.5 text-[28px] font-bold tracking-[-0.02em] text-text">{{ copy.title }}</h1>
				<p class="mt-2 text-secondary">{{ copy.subtitle }}</p>
			</div>
			<Button v-if="can('roles.manage')" @click="createOpen = true">
				<Plus class="size-4" aria-hidden="true" />
				{{ createCopy.open }}
			</Button>
		</div>

		<div v-if="isPending" class="mt-8 space-y-2">
			<div v-for="n in 3" :key="n" class="h-[72px] animate-pulse rounded-card bg-surface-subtle" />
		</div>

		<div v-else-if="isError" class="mt-8 rounded-card border border-border bg-surface p-8 shadow-card">
			<h2 class="text-[20px] font-semibold text-text">{{ copy.errorTitle }}</h2>
			<button class="mt-4 text-[15px] font-semibold text-accent-text" @click="refetch()">{{ copy.retry }}</button>
		</div>

		<ul v-else class="@container mt-8 divide-y divide-divider rounded-card border border-border bg-surface shadow-card">
			<li v-for="role in roles" :key="role.id">
				<RouterLink
					:to="`/${workspace.slug}/settings/roles/${role.id}`"
					class="flex min-h-[72px] flex-wrap items-center gap-4 px-5 py-3 hover:bg-row-hover @max-lg:gap-y-1"
				>
					<p class="flex min-w-0 flex-1 items-center gap-2 text-[15px] font-semibold text-text @max-lg:basis-full">
						<span class="truncate">{{ role.label }}</span>
						<span v-if="role.is_admin" class="shrink-0 rounded-chip bg-accent-soft px-2 py-0.5 text-[14px] text-accent-soft-text">
							{{ copy.admin }}
						</span>
					</p>
					<span class="w-[140px] shrink-0 text-[14px] text-muted @max-lg:w-auto">{{ count(role.members_count, copy.oneMember, copy.members) }}</span>
					<span class="w-[150px] shrink-0 text-[14px] text-muted @max-lg:w-auto">{{ permissions(role) }}</span>
				</RouterLink>
			</li>
		</ul>

		<NewRoleDialog v-model:open="createOpen" />
	</div>
</template>
