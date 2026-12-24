<script setup>
import { ref } from 'vue'
import { ChevronDown } from 'lucide-vue-next'
import { fill } from '@/lib/fill'
import { TONES } from '@/lib/tones'
import AvatarStack from '@/ui/AvatarStack.vue'
import AddTask from './AddTask.vue'
import DueDate from './DueDate.vue'
import PriorityBadge from './PriorityBadge.vue'
import TasksFrame from './TasksFrame.vue'
import { useTaskPanel } from './useTaskPanel'
import { tasksCopy } from './copy'

/** The project's tasks as rows, under their columns. A column can be folded away. */
defineProps({ project: { type: Object, required: true } })
const copy = tasksCopy.board
const { taskLink } = useTaskPanel()

const closed = ref([]) // ids of the folded columns
const toggle = (id) => (closed.value = closed.value.includes(id) ? closed.value.filter((other) => other !== id) : [...closed.value, id])
</script>

<template>
	<TasksFrame :project="project">
		<template #loading>
			<div class="flex flex-col gap-5">
				<div v-for="column in project.columns" :key="column.id" class="h-[120px] animate-pulse rounded-card bg-surface-subtle" />
			</div>
		</template>

		<template #default="{ tasks }">
			<div class="flex flex-col gap-5">
				<section v-for="column in project.columns" :key="column.id" :aria-labelledby="`list-column-${column.id}`" class="panel rounded-card bg-surface">
					<h2>
						<button
							type="button"
							:aria-expanded="!closed.includes(column.id)"
							:class="closed.includes(column.id) ? 'rounded-card' : 'rounded-t-card'"
							class="flex h-12 w-full items-center gap-2.5 px-5 text-left"
							@click="toggle(column.id)"
						>
							<ChevronDown class="size-4 shrink-0 text-muted transition-transform" :class="closed.includes(column.id) ? '-rotate-90' : ''" aria-hidden="true" />
							<span class="size-2.5 shrink-0 rounded-full" :class="TONES[column.color].solid" aria-hidden="true" />
							<span :id="`list-column-${column.id}`" class="min-w-0 truncate font-extrabold text-text">{{ column.name }}</span>
							<!-- Read out as "4 tasks": on its own the number could be a limit or a position. -->
							<span class="text-[14px] text-muted" aria-hidden="true">{{ tasks.filter((task) => task.column_id === column.id).length }}</span>
							<span class="sr-only">{{ tasks.filter((task) => task.column_id === column.id).length === 1 ? copy.countOne : fill(copy.count, { n: tasks.filter((task) => task.column_id === column.id).length }) }}</span>
						</button>
					</h2>
					<div v-show="!closed.includes(column.id)" class="overflow-hidden rounded-b-card border-t border-divider">
						<ul class="divide-y divide-divider">
							<li
								v-for="task in tasks.filter((other) => other.column_id === column.id)"
								:key="task.id"
								class="relative flex min-h-12 items-center gap-4 px-5 py-2 hover:bg-surface-subtle max-md:flex-wrap max-md:gap-y-1"
							>
								<RouterLink
									:to="taskLink(task.id)"
									class="min-w-0 flex-1 truncate font-semibold after:absolute after:inset-0 max-md:basis-full"
									:class="task.completed_at ? 'text-muted' : 'text-text'"
								>
									{{ task.title }}
								</RouterLink>
								<AvatarStack v-if="task.assignees.length" :people="task.assignees" :max="3" />
								<DueDate v-if="task.due_date" :task="task" class="w-[90px]" />
								<PriorityBadge :priority="task.priority" class="w-[92px]" />
							</li>
						</ul>
						<p v-if="!project.me.can_contribute && !tasks.some((task) => task.column_id === column.id)" class="px-5 py-3 text-[14px] text-muted">
							{{ copy.emptyColumn }}
						</p>
						<AddTask v-if="project.me.can_contribute" :project="project" :column="column" class="p-2" />
					</div>
				</section>
			</div>
		</template>
	</TasksFrame>
</template>
