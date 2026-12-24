<script setup>
import { computed } from 'vue'
import { DialogClose, DialogContent, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from 'reka-ui'
import { Maximize2, X } from 'lucide-vue-next'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import TaskDetail from './TaskDetail.vue'
import { useTaskPanel } from './useTaskPanel'
import { tasksCopy } from './copy'

/** The task in ?task=, on the right side of whatever page is open. */
const copy = tasksCopy.panel
const workspace = useWorkspaceStore()
const { taskId, closeTask } = useTaskPanel()
const open = computed({ get: () => taskId.value !== null, set: (value) => !value && closeTask() })

/**
 * Closing by hand hands focus back to the card that opened the panel. A deleted task
 * has no card left, so focus would land on <body> and the next Tab would restart at
 * the skip link. AppLayout moves focus to the page's own landmark when a page is
 * replaced under it; only the query changes here, so the panel says it itself. The
 * timeout lets the closing dialog give focus up first.
 */
function taskGone() {
	closeTask()
	setTimeout(() => document.getElementById('main')?.focus({ preventScroll: true }))
}
const iconClass = 'flex size-10 items-center justify-center rounded-nav text-secondary hover:bg-surface-subtle hover:text-text'
</script>

<template>
	<DialogRoot v-model:open="open">
		<DialogPortal>
			<DialogOverlay class="fixed inset-0 z-40 bg-overlay" />
			<DialogContent
				:aria-describedby="undefined"
				class="fixed inset-y-0 right-0 z-40 flex w-[620px] max-w-full flex-col bg-surface shadow-popover outline-none"
			>
				<div class="flex h-14 shrink-0 items-center gap-1 border-b border-divider px-4">
					<DialogTitle class="mr-auto text-[14px] font-bold text-muted">{{ copy.title }}</DialogTitle>
					<RouterLink :to="`/${workspace.slug}/tasks/${taskId}`" :aria-label="copy.fullPage" :title="copy.fullPage" :class="iconClass">
						<Maximize2 class="size-[18px]" aria-hidden="true" />
					</RouterLink>
					<DialogClose :aria-label="copy.close" :class="iconClass"><X class="size-5" aria-hidden="true" /></DialogClose>
				</div>
				<div class="min-h-0 flex-1 overflow-y-auto p-6 max-md:p-5">
					<TaskDetail v-if="taskId" :key="taskId" :task-id="taskId" @gone="taskGone" />
				</div>
			</DialogContent>
		</DialogPortal>
	</DialogRoot>
</template>
