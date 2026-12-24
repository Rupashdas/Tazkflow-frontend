<script setup>
import AvatarStack from '@/ui/AvatarStack.vue'
import DueDate from './DueDate.vue'
import PriorityBadge from './PriorityBadge.vue'

/** One task on the board. Flat at rest and lifting on hover, the way a project tile does, because it opens. */
defineProps({ task: { type: Object, required: true } })
</script>

<template>
	<article class="panel rounded-control bg-surface p-3.5 transition-shadow hover:shadow-popover">
		<h3 class="text-[15px] leading-snug font-semibold break-words text-text">{{ task.title }}</h3>
		<div class="mt-3 flex min-h-7 items-center gap-2.5">
			<PriorityBadge :priority="task.priority" />
			<DueDate v-if="task.due_date" :task="task" />
			<AvatarStack v-if="task.assignees.length" :people="task.assignees" :max="3" class="ml-auto" />
		</div>
	</article>
</template>
