<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { DialogContent, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from 'reka-ui'
import { Menu, X } from 'lucide-vue-next'
import { workspaceCopy } from '@/features/workspaces/copy'
import { useCurrentWorkspace } from '@/features/workspaces/queries'
import AppSidebar from './AppSidebar.vue'

const copy = workspaceCopy.shell
const route = useRoute()
const { data: current } = useCurrentWorkspace()

const drawerOpen = ref(false)

// Picking a page in the drawer should show the page, not leave the drawer over it.
watch(
	() => route.fullPath,
	() => {
		drawerOpen.value = false
	},
)
</script>

<template>
	<div class="flex min-h-screen bg-page max-md:flex-col">
		<!-- 272px on desktop, narrower below 1024px, a drawer below 768px. -->
		<aside
			class="sticky top-0 h-screen w-[272px] shrink-0 self-start overflow-y-auto border-r border-border bg-surface p-5 max-lg:w-[216px] max-md:hidden"
		>
			<AppSidebar />
		</aside>

		<header class="flex h-14 items-center gap-3 border-b border-border bg-surface px-4 md:hidden">
			<button
				type="button"
				:aria-label="copy.openMenu"
				class="flex size-10 items-center justify-center rounded-control text-secondary hover:bg-surface-subtle"
				@click="drawerOpen = true"
			>
				<Menu class="size-5" aria-hidden="true" />
			</button>
			<span class="truncate text-[16px] font-semibold text-text">{{ current?.name }}</span>
		</header>

		<DialogRoot v-model:open="drawerOpen">
			<DialogPortal>
				<DialogOverlay class="fixed inset-0 z-50 bg-overlay md:hidden" />
				<DialogContent
					:aria-describedby="undefined"
					class="fixed inset-y-0 left-0 z-50 w-[288px] max-w-[85vw] overflow-y-auto border-r border-border bg-surface p-5 shadow-popover md:hidden"
				>
					<DialogTitle class="sr-only">{{ copy.menu }}</DialogTitle>
					<button
						type="button"
						:aria-label="copy.closeMenu"
						class="absolute right-3 top-3 flex size-10 items-center justify-center rounded-control text-icon-muted hover:text-text"
						@click="drawerOpen = false"
					>
						<X class="size-5" aria-hidden="true" />
					</button>
					<div class="h-full pt-10">
						<AppSidebar />
					</div>
				</DialogContent>
			</DialogPortal>
		</DialogRoot>

		<main class="min-w-0 flex-1">
			<RouterView />
		</main>
	</div>
</template>
