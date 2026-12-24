<script setup>
import { computed } from 'vue'
import { CalendarClock, InfinityIcon, TriangleAlert } from 'lucide-vue-next'
import { fill } from '@/lib/fill'
import { formatDay } from '@/lib/intl'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import AvatarStack from '@/ui/AvatarStack.vue'
import ProgressBar from './ProgressBar.vue'
import ProjectMark from './ProjectMark.vue'
import StatusBadge from './StatusBadge.vue'
import { isOngoing } from './labels'
import { projectsCopy } from './copy'

const props = defineProps({ project: { type: Object, required: true } })
const copy = projectsCopy.card
const workspace = useWorkspaceStore()

const due = computed(() => props.project.end_date && fill(copy.due, { date: formatDay(props.project.end_date) }))
const ongoing = computed(() => isOngoing(props.project))
</script>

<template>
	<!-- The name is the link; its ::after covers the card, so the whole card opens the project. -->
	<article class="panel relative flex h-full flex-col rounded-card bg-surface p-5 transition-shadow hover:shadow-popover">
		<div class="flex items-start gap-3">
			<ProjectMark :project="project" />
			<div class="min-w-0 flex-1">
				<h2 class="truncate text-[17px] font-extrabold tracking-[-0.01em] text-text">
					<RouterLink :to="`/${workspace.slug}/projects/${project.id}`" class="after:absolute after:inset-0 after:rounded-card">
						{{ project.name }}
					</RouterLink>
				</h2>
				<StatusBadge :status="project.status" class="mt-1.5" />
			</div>
		</div>
		<p class="mt-4 line-clamp-2 min-h-[42px] text-[14px] text-secondary">{{ project.description || copy.noDescription }}</p>
		<ProgressBar :progress="project.progress" class="mt-4" />
		<div class="mt-auto flex items-center justify-between gap-3 pt-4">
			<AvatarStack :people="project.members" />
			<span v-if="due" class="flex items-center gap-1.5 text-[13px]" :class="project.at_risk ? 'font-bold text-danger-text' : 'text-muted'">
				<TriangleAlert v-if="project.at_risk" class="size-4" aria-hidden="true" />
				<CalendarClock v-else class="size-4" aria-hidden="true" />
				<span v-if="project.at_risk" class="sr-only">{{ copy.atRisk }}</span>
				{{ due }}
			</span>
			<span v-else-if="ongoing" class="flex items-center gap-1.5 text-[13px] text-muted">
				<InfinityIcon class="size-4" aria-hidden="true" />
				{{ copy.ongoing }}
			</span>
		</div>
	</article>
</template>
