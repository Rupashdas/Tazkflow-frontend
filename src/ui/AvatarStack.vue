<script setup>
import { computed } from 'vue'
import { initials } from '@/lib/initials'

/** A few people overlapping, then "+3". Screen readers get the names. */
const props = defineProps({
	people: { type: Array, required: true }, // [{ id, name, avatar }]
	max: { type: Number, default: 4 },
})

const shown = computed(() => props.people.slice(0, props.max))
const names = computed(() => props.people.map((person) => person.name).join(', '))
const circle = 'size-7 rounded-full border-2 border-surface'
</script>

<template>
	<span class="flex -space-x-2" :title="names">
		<span class="sr-only">{{ names }}</span>
		<template v-for="person in shown" :key="person.id">
			<img v-if="person.avatar" :src="person.avatar" alt="" class="object-cover" :class="circle" />
			<span
				v-else
				class="flex items-center justify-center bg-accent-soft text-[11px] font-extrabold text-accent-soft-text"
				:class="circle"
				aria-hidden="true"
				>{{ initials(person.name) }}</span
			>
		</template>
		<span
			v-if="people.length > max"
			class="flex items-center justify-center bg-surface-subtle text-[11px] font-extrabold text-secondary"
			:class="circle"
			aria-hidden="true"
			>+{{ people.length - max }}</span
		>
	</span>
</template>
