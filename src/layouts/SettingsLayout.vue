<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import { useCan } from '@/features/workspaces/useCan'
import { useCurrentWorkspace } from '@/features/workspaces/queries'
import { layoutCopy } from './copy'

/** The frame of every settings page. Its nav lives in the app sidebar (AppSidebar). */
const copy = layoutCopy.settings
const workspace = useWorkspaceStore()
const route = useRoute()
const { can, ready } = useCan()
// The same query useCan reads. If it fails, "ready" never comes, so say so.
const { isError: workspaceFailed, refetch: retryWorkspace } = useCurrentWorkspace()

// The capability the open page needs, if any (set as route meta).
const needed = computed(() => route.matched.map((record) => record.meta.capability).find(Boolean) ?? null)
</script>

<template>
	<div>
		<!-- A container: the pages lay their rows out by the room they get here, not by the screen. -->
		<div class="@container mx-auto w-full min-w-0 max-w-[1200px] px-10 pt-8 pb-12 max-md:px-5 max-md:pt-5">
			<div
				v-if="needed && !ready && workspaceFailed"
				class="rounded-card border border-border bg-surface p-9 shadow-card"
				role="alert"
			>
				<h1 class="text-[20px] font-extrabold tracking-[-0.02em] text-text">{{ copy.loadFailedTitle }}</h1>
				<p class="mt-2 text-secondary">{{ copy.loadFailedBody }}</p>
				<button
					type="button"
					class="mt-5 inline-flex min-h-10 items-center text-[15px] font-semibold text-accent-text"
					@click="retryWorkspace()"
				>
					{{ copy.retry }}
				</button>
			</div>

			<!-- Until the workspace has loaded we cannot tell, so neither page nor refusal. -->
			<div v-else-if="needed && !ready" class="space-y-3">
				<div class="h-5 w-[120px] animate-pulse rounded-control bg-surface-subtle" />
				<div class="h-9 w-[280px] animate-pulse rounded-control bg-surface-subtle" />
			</div>

			<div
				v-else-if="needed && !can(needed)"
				class="rounded-card border border-border bg-surface p-9 shadow-card"
				role="status"
			>
				<h1 class="text-[20px] font-extrabold tracking-[-0.02em] text-text">{{ copy.noAccessTitle }}</h1>
				<p class="mt-2 max-w-[560px] text-secondary">{{ copy.noAccessBody }}</p>
				<RouterLink
					:to="`/${workspace.slug}`"
					class="mt-5 inline-flex min-h-10 items-center text-[15px] font-semibold text-accent-text"
				>
					{{ copy.backHome }}
				</RouterLink>
			</div>

			<RouterView v-else />
		</div>
	</div>
</template>
