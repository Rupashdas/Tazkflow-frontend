<script setup>
import { roleTone } from './tone'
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
	<div class="max-w-[1000px]">
		<div class="flex items-start justify-between gap-4 @max-xl:flex-col">
			<div>
				<h1 class="text-[40px] leading-[1.05] font-extrabold tracking-[-0.035em] text-text max-md:text-[30px]">{{ copy.title }}</h1>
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
			<h2 class="text-[20px] font-extrabold tracking-[-0.02em] text-text">{{ copy.errorTitle }}</h2>
			<button class="mt-4 text-[15px] font-semibold text-accent-text" @click="refetch()">{{ copy.retry }}</button>
		</div>

		<!-- Each role as a block in its own colour, the same colour it has on Members. -->
		<ul v-else class="mt-8 grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3">
			<li v-for="role in roles" :key="role.id">
				<RouterLink
					:to="`/${workspace.slug}/settings/roles/${role.id}`"
					class="flex h-full flex-col rounded-card p-5 transition-[filter] hover:brightness-[0.97]"
					:class="[roleTone(role).bg, roleTone(role).fg]"
				>
					<span class="truncate text-[22px] leading-tight font-extrabold tracking-[-0.02em]">{{ role.label }}</span>
					<span class="mt-1 text-[14px] font-medium">{{ count(role.members_count, copy.oneMember, copy.members) }}</span>
					<span class="mt-auto pt-4 text-[14px] font-bold">{{ role.is_admin ? copy.admin : permissions(role) }}</span>
				</RouterLink>
			</li>
		</ul>

		<NewRoleDialog v-model:open="createOpen" />
	</div>
</template>
