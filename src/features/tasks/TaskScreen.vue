<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft } from 'lucide-vue-next'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import { useProject } from '@/features/projects/queries'
import TaskDetail from './TaskDetail.vue'
import { useTask } from './queries'
import { tasksCopy } from './copy'

/** A task on a page of its own: what a shared link opens. */
const route = useRoute()
const router = useRouter()
const workspace = useWorkspaceStore()
const taskId = computed(() => Number(route.params.task))
const { data: task } = useTask(taskId)
const { data: project } = useProject(computed(() => task.value?.project_id))
const projectPath = computed(() => `/${workspace.slug}/projects${project.value ? `/${project.value.id}` : ''}`)
</script>

<template>
	<div class="mx-auto w-full max-w-[820px] px-10 pt-8 pb-12 max-md:px-5 max-md:pt-5">
		<RouterLink :to="projectPath" class="mb-5 inline-flex items-center gap-2 text-[15px] font-semibold text-accent-text">
			<ArrowLeft class="size-4" aria-hidden="true" />
			{{ project?.name ?? tasksCopy.panel.allProjects }}
		</RouterLink>
		<div class="panel rounded-card bg-surface p-7 max-md:p-5">
			<TaskDetail :key="taskId" :task-id="taskId" @gone="router.replace(projectPath)" />
		</div>
	</div>
</template>
