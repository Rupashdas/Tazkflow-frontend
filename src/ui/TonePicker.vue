<script setup>
import { useId } from 'vue'
import { RadioGroupItem, RadioGroupRoot } from 'reka-ui'
import { Check } from 'lucide-vue-next'
import { TONE_NAMES, TONES } from '@/lib/tones'

/** One of the eight colours. Arrow keys move between them; the chosen one has a check, not only a ring. */
defineProps({
	modelValue: { type: String, required: true },
	label: { type: String, required: true },
})

defineEmits(['update:modelValue'])

const id = useId()
</script>

<template>
	<div>
		<p :id="id" class="mb-2 text-[14px] font-bold text-text">{{ label }}</p>
		<RadioGroupRoot
			:model-value="modelValue"
			:aria-labelledby="id"
			orientation="horizontal"
			class="flex flex-wrap gap-2"
			@update:model-value="$emit('update:modelValue', $event)"
		>
			<RadioGroupItem
				v-for="(name, tone) in TONE_NAMES"
				:key="tone"
				:value="tone"
				:aria-label="name"
				:title="name"
				class="flex size-10 items-center justify-center rounded-control"
				:class="[TONES[tone].bg, TONES[tone].fg, modelValue === tone ? `ring-2 ring-inset ${TONES[tone].ring}` : '']"
			>
				<Check v-if="modelValue === tone" class="size-5" stroke-width="3" aria-hidden="true" />
			</RadioGroupItem>
		</RadioGroupRoot>
	</div>
</template>
