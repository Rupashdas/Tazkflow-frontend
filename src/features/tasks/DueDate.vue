<script setup>
import { CalendarClock, TriangleAlert } from 'lucide-vue-next'
import { formatDay } from '@/lib/intl'
import { tasksCopy } from './copy'

/** A task's due date; red with a warning sign while it is late and open. */
defineProps({ task: { type: Object, required: true } })
</script>

<template>
	<span class="inline-flex items-center gap-1.5 text-[13px]" :class="task.overdue ? 'font-bold text-danger-text' : 'text-muted'">
		<component :is="task.overdue ? TriangleAlert : CalendarClock" class="size-3.5" aria-hidden="true" />
		<span class="sr-only">{{ task.overdue ? tasksCopy.overdue : tasksCopy.due }}</span>
		{{ formatDay(task.due_date) }}
	</span>
</template>
