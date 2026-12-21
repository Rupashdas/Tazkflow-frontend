<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeft } from 'lucide-vue-next'
import { fill } from '@/lib/fill'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import { useCapabilities, useRole } from './queries'
import { rolesCopy } from './copy'

const copy = rolesCopy.role
const route = useRoute()
const workspace = useWorkspaceStore()

const id = computed(() => route.params.role)
const { data: role, isPending, isError, error, refetch } = useRole(id)
const { data: modules } = useCapabilities()

const members = computed(() =>
	role.value?.members_count === 1 ? copy.oneMember : fill(copy.members, { count: role.value?.members_count ?? 0 }),
)

const has = (name) => role.value?.capabilities.includes(name) ?? false
</script>

<template>
	<div class="max-w-[720px]">
		<RouterLink
			:to="`/${workspace.slug}/settings/roles`"
			class="inline-flex min-h-10 items-center gap-1.5 text-[15px] font-semibold text-accent-text"
		>
			<ArrowLeft class="size-4" aria-hidden="true" />
			{{ copy.back }}
		</RouterLink>

		<div v-if="isPending" class="mt-6 space-y-3">
			<div class="h-9 w-[240px] animate-pulse rounded-control bg-surface-subtle" />
			<div class="h-[280px] animate-pulse rounded-card bg-surface-subtle" />
		</div>

		<div v-else-if="isError" class="mt-6 rounded-card border border-border bg-surface p-8 shadow-card">
			<h2 class="text-[20px] font-semibold text-text">
				{{ error?.response?.status === 404 ? copy.notFound : copy.errorTitle }}
			</h2>
			<button v-if="error?.response?.status !== 404" class="mt-4 text-[15px] font-semibold text-accent-text" @click="refetch()">
				{{ copy.retry }}
			</button>
		</div>

		<template v-else>
			<p class="mt-6 text-[13px] font-semibold uppercase tracking-[0.08em] text-muted">{{ copy.overline }}</p>
			<h1 class="mt-2.5 text-[28px] font-bold tracking-[-0.02em] text-text">{{ role.label }}</h1>
			<p class="mt-2 text-secondary">{{ members }}</p>

			<p v-if="role.is_admin" class="mt-6 rounded-control bg-accent-soft px-4 py-3 text-[14px] text-accent-soft-text">
				{{ copy.adminNote }}
			</p>

			<section class="mt-8 rounded-card border border-border bg-surface p-7 shadow-card max-md:p-5">
				<h2 class="text-[20px] font-semibold text-text">{{ copy.permissions }}</h2>

				<fieldset v-for="group in modules ?? []" :key="group.module" class="mt-6">
					<legend class="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted">
						{{ copy.modules[group.module] ?? group.module }}
					</legend>
					<label
						v-for="capability in group.capabilities"
						:key="capability.name"
						class="mt-3 flex items-start gap-3 text-[15px] text-text"
					>
						<input type="checkbox" :checked="has(capability.name)" disabled class="mt-0.5 size-5 accent-accent" />
						<span>{{ capability.label }}</span>
					</label>
				</fieldset>
			</section>
		</template>
	</div>
</template>
