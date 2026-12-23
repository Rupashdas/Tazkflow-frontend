<script setup>
import { computed } from 'vue'
import { formatDay } from '@/lib/intl'
import ProjectPeople from './ProjectPeople.vue'
import { PRIORITIES, STATUSES } from './labels'
import { projectsCopy } from './copy'

const props = defineProps({ project: { type: Object, required: true } })
const copy = projectsCopy.overview

const facts = computed(() => [
	{ label: copy.status, value: STATUSES[props.project.status].label },
	{ label: copy.priority, value: PRIORITIES[props.project.priority].label },
	{ label: copy.starts, value: props.project.start_date ? formatDay(props.project.start_date) : copy.notSet },
	{ label: copy.ends, value: props.project.end_date ? formatDay(props.project.end_date) : copy.notSet },
])
</script>

<template>
	<div class="grid grid-cols-1 items-start gap-6 @4xl:grid-cols-[1fr_380px]">
		<section class="rounded-card border border-border bg-surface p-7 shadow-card max-md:p-5">
			<h2 class="text-[20px] font-extrabold tracking-[-0.02em] text-text">{{ copy.about }}</h2>
			<p class="mt-3 whitespace-pre-line text-secondary">{{ project.description || copy.noDescription }}</p>
			<dl class="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-divider pt-6">
				<div v-for="fact in facts" :key="fact.label">
					<dt class="text-[14px] text-muted">{{ fact.label }}</dt>
					<dd class="mt-0.5 font-bold text-text">{{ fact.value }}</dd>
				</div>
			</dl>
		</section>

		<ProjectPeople :project="project" />
	</div>
</template>
