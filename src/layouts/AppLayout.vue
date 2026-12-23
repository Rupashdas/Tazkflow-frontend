<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { DialogContent, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from 'reka-ui'
import { ChevronRight, Menu, Search, X } from 'lucide-vue-next'
import { workspaceCopy } from '@/features/workspaces/copy'
import { useProject } from '@/features/projects/queries'
import AppSidebar from './AppSidebar.vue'
import AppRail from './AppRail.vue'
import SettingsNav from './SettingsNav.vue'
import CommandPalette from './CommandPalette.vue'
import { useNavGroups } from './useNavGroups'
import { layoutCopy } from './copy'

const copy = workspaceCopy.shell
const barCopy = layoutCopy.topBar
const route = useRoute()
const groups = useNavGroups()
const { data: project } = useProject(computed(() => route.params.project))

const drawerOpen = ref(false)
const main = ref(null)

// On a settings page the main menu folds to an icon rail and the settings
// pages take the room beside it.
const inSettings = computed(() => /^\/[^/]+\/(account|settings)(\/|$)/.test(route.path))
const paletteOpen = ref(false)

// Picking a page in the drawer should show the page, not leave the drawer over it.
watch(
	() => route.fullPath,
	() => {
		drawerOpen.value = false
	},
)

// A new page replaces <main> under a focus still on the link that asked for it,
// so move there. The path only: ?member=, ?role= and ?tab= stay on the page.
// The timeout lets a closing menu or palette hand focus back first. Focus already
// inside the page or a dialog was put there on purpose, so it stays.
watch(
	() => route.path,
	() =>
		setTimeout(() => {
			const active = document.activeElement
			if (!main.value || main.value.contains(active) || active?.closest('[role="dialog"]')) return
			main.value.focus({ preventScroll: true })
		}),
	{ flush: 'post' },
)

// Where the open page sits: Home, or Settings › group › page. A role's own
// page counts as Roles, the page it is opened from.
const crumbs = computed(() => {
	for (const group of groups.value) {
		const item = group.items.find((entry) => route.path.startsWith(entry.to))
		if (item) return [{ label: barCopy.settings }, { label: group.label }, { label: item.label, to: item.to }]
	}
	if (route.params.project) {
		// The last crumb is also the page's accessible name, so it must be a real
		// word: while the project loads, and on one that is gone, "Projects" alone
		// says where you are. An ellipsis would be read out, and would stay on a 404.
		const name = project.value?.name
		if (!name) return [{ label: copy.projects }]
		return [{ label: copy.projects }, { label: name, to: `/${route.params.workspace}/projects/${route.params.project}` }]
	}
	if (route.name === 'projects') return [{ label: copy.projects }]
	return [{ label: copy.home }]
})

function openSearchFromDrawer() {
	drawerOpen.value = false
	paletteOpen.value = true
}

// Ctrl K (⌘K on a Mac) opens the palette from anywhere in the app.
function onKeydown(event) {
	if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
		event.preventDefault()
		paletteOpen.value = !paletteOpen.value
	}
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
	<div class="flex min-h-screen bg-page">
		<!-- The first Tab stop, seen only when focused: past the menus, straight to the page. -->
		<a
			href="#main"
			class="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-control focus:bg-surface focus:px-4 focus:py-2.5 focus:text-[15px] focus:font-bold focus:text-accent-text focus:shadow-popover"
			@click.prevent="main.focus()"
		>
			{{ layoutCopy.skipToContent }}
		</a>

		<!-- 260px on desktop, narrower below 1024px, a drawer below 768px. In settings: rail + settings pages. -->
		<aside
			v-if="!inSettings"
			class="sticky top-0 h-screen w-[260px] shrink-0 self-start overflow-y-auto border-r border-divider bg-sidebar px-3.5 py-5 max-lg:w-[232px] max-md:hidden"
		>
			<AppSidebar />
		</aside>
		<div v-else class="sticky top-0 flex h-screen shrink-0 self-start max-md:hidden">
			<div class="h-full overflow-y-auto border-r border-divider bg-surface-subtle py-4">
				<AppRail @search="paletteOpen = true" />
			</div>
			<aside class="h-full w-[232px] overflow-y-auto border-r border-divider bg-sidebar px-3 py-4 max-lg:w-[208px]">
				<SettingsNav />
			</aside>
		</div>

		<DialogRoot v-model:open="drawerOpen">
			<DialogPortal>
				<DialogOverlay class="fixed inset-0 z-50 bg-overlay md:hidden" />
				<DialogContent
					:aria-describedby="undefined"
					class="fixed inset-y-0 left-0 z-50 max-w-[88vw] overflow-y-auto bg-sidebar py-5 shadow-popover md:hidden"
					:class="inSettings ? 'w-[320px] px-2' : 'w-[288px] px-3.5'"
				>
					<DialogTitle class="sr-only">{{ copy.menu }}</DialogTitle>
					<button
						type="button"
						:aria-label="copy.closeMenu"
						class="absolute top-3 right-3 flex size-10 items-center justify-center rounded-nav text-secondary hover:bg-border/60 hover:text-text"
						@click="drawerOpen = false"
					>
						<X class="size-5" aria-hidden="true" />
					</button>
					<div v-if="!inSettings" class="h-full pt-10">
						<AppSidebar />
					</div>
					<div v-else class="flex h-full gap-1 pt-10">
						<AppRail @search="openSearchFromDrawer" />
						<SettingsNav class="min-w-0 flex-1" />
					</div>
				</DialogContent>
			</DialogPortal>
		</DialogRoot>

		<div class="flex min-w-0 flex-1 flex-col">
			<header
				class="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-divider bg-page/90 px-10 backdrop-blur max-md:px-3"
			>
				<button
					type="button"
					:aria-label="copy.openMenu"
					class="flex size-10 items-center justify-center rounded-nav text-secondary hover:bg-surface-subtle md:hidden"
					@click="drawerOpen = true"
				>
					<Menu class="size-5" aria-hidden="true" />
				</button>

				<nav :aria-label="barCopy.breadcrumb" class="min-w-0">
					<ol class="flex min-w-0 items-center gap-1.5 text-[14px] text-muted">
						<li
							v-for="(crumb, index) in crumbs"
							:key="index"
							class="flex min-w-0 items-center gap-1.5"
							:class="index < crumbs.length - 1 ? 'max-md:hidden' : ''"
						>
							<ChevronRight v-if="index > 0" class="size-3.5 shrink-0 max-md:hidden" aria-hidden="true" />
							<RouterLink
								v-if="crumb.to && index === crumbs.length - 1"
								:to="crumb.to"
								aria-current="page"
								class="truncate font-bold text-text max-md:text-[16px]"
							>
								{{ crumb.label }}
							</RouterLink>
							<span
								v-else
								class="truncate"
								:class="index === crumbs.length - 1 ? 'font-bold text-text max-md:text-[16px]' : ''"
							>
								{{ crumb.label }}
							</span>
						</li>
					</ol>
				</nav>

				<button
					type="button"
					class="ml-auto flex h-10 w-[320px] items-center gap-2.5 rounded-control bg-surface-subtle px-3 text-[14px] text-muted hover:text-secondary max-lg:w-[240px] max-md:w-10 max-md:justify-center max-md:px-0"
					aria-keyshortcuts="Control+K Meta+K"
					@click="paletteOpen = true"
				>
					<Search class="size-4 shrink-0" aria-hidden="true" />
					<span class="truncate max-md:sr-only">{{ barCopy.search }}</span>
					<kbd
						class="ml-auto rounded-[6px] bg-surface px-1.5 py-0.5 font-sans text-[12px] font-bold text-secondary shadow-card max-md:hidden"
						aria-hidden="true"
						>Ctrl K</kbd
					>
				</button>
			</header>

			<!-- Named after the page, so that is what is read when focus lands here. -->
			<main id="main" ref="main" tabindex="-1" :aria-label="crumbs.at(-1).label" class="min-w-0 flex-1">
				<RouterView />
			</main>
		</div>

		<CommandPalette v-model:open="paletteOpen" />
	</div>
</template>
