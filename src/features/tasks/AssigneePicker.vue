<script setup>
import { computed, ref } from 'vue'
import { PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger } from 'reka-ui'
import { Check, UserPlus } from 'lucide-vue-next'
import Avatar from '@/ui/Avatar.vue'
import AvatarStack from '@/ui/AvatarStack.vue'
import { tasksCopy } from './copy'

/** Who does the task. Several people may be ticked; it saves once, when the list closes. */
const props = defineProps({
	task: { type: Object, required: true },
	people: { type: Array, required: true }, // the project's members
	disabled: { type: Boolean, default: false },
})
const emit = defineEmits(['change'])
const copy = tasksCopy.assignees

const current = computed(() => props.task.assignees.map((person) => person.id))
const picked = ref([])

// The API refuses a new assignee who is a viewer or is deactivated in the workspace.
// Someone already on the task stays listed either way, so they can be taken off.
const choices = computed(() => {
	const offered = props.people.filter((person) => (person.is_active && person.role !== 'viewer') || current.value.includes(person.id))
	// Someone on the task but no longer in the project at all: shown so they can be
	// taken off. Built from the members alone, they would have no row to untick.
	return [...offered, ...props.task.assignees.filter((person) => !props.people.some((member) => member.id === person.id))]
})

function onOpen(open) {
	if (open) {
		picked.value = [...current.value]
		return
	}
	const same = picked.value.length === current.value.length && picked.value.every((id) => current.value.includes(id))
	if (!same) emit('change', picked.value)
}

function toggle(id) {
	picked.value = picked.value.includes(id) ? picked.value.filter((other) => other !== id) : [...picked.value, id]
}
</script>

<template>
	<PopoverRoot @update:open="onOpen">
		<PopoverTrigger
			:aria-label="copy.label"
			:disabled="disabled"
			class="flex h-11 min-w-[220px] items-center gap-2.5 rounded-control border border-border-strong bg-surface px-4 text-[15px] disabled:opacity-60"
		>
			<template v-if="task.assignees.length">
				<AvatarStack :people="task.assignees" />
				<span class="truncate text-text" aria-hidden="true">{{ task.assignees.length === 1 ? task.assignees[0].name : '' }}</span>
			</template>
			<template v-else>
				<UserPlus class="size-4 text-muted" aria-hidden="true" />
				<span class="text-muted">{{ copy.none }}</span>
			</template>
		</PopoverTrigger>
		<PopoverPortal>
			<PopoverContent
				align="start"
				:side-offset="6"
				class="z-50 max-h-[320px] w-[280px] overflow-y-auto rounded-control border border-border bg-surface p-1.5 shadow-popover"
			>
				<label
					v-for="person in choices"
					:key="person.id"
					class="flex cursor-pointer items-center gap-3 rounded-nav px-2.5 py-2 hover:bg-surface-subtle has-focus-visible:ring-2 has-focus-visible:ring-accent"
				>
					<input type="checkbox" class="sr-only" :checked="picked.includes(person.id)" @change="toggle(person.id)" />
					<Avatar :name="person.name" :src="person.avatar" size="sm" />
					<span class="min-w-0 flex-1 truncate font-semibold text-text">{{ person.name }}</span>
					<Check v-if="picked.includes(person.id)" class="size-4 text-accent-text" stroke-width="3" aria-hidden="true" />
				</label>
			</PopoverContent>
		</PopoverPortal>
	</PopoverRoot>
</template>
