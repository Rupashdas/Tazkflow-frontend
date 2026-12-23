<script setup>
import { useId } from 'vue'

/** TextField for more than one line. */
defineProps({
	modelValue: { type: String, required: true },
	label: { type: String, required: true },
	rows: { type: Number, default: 3 },
	error: String,
	hint: String,
})

defineEmits(['update:modelValue'])

const id = useId()
</script>

<template>
	<div>
		<label :for="id" class="mb-2 block text-[14px] font-bold text-text">{{ label }}</label>
		<textarea
			:id="id"
			:rows="rows"
			:value="modelValue"
			:aria-invalid="error ? 'true' : undefined"
			:aria-describedby="error || hint ? `${id}-help` : undefined"
			class="w-full resize-y rounded-control border bg-surface px-4 py-2.5 text-[16px] text-text placeholder:text-muted"
			:class="error ? 'border-danger' : 'border-border-strong'"
			@input="$emit('update:modelValue', $event.target.value)"
		/>
		<p v-if="error" :id="`${id}-help`" class="mt-1.5 text-[14px] text-danger-text">{{ error }}</p>
		<p v-else-if="hint" :id="`${id}-help`" class="mt-1.5 text-[14px] text-muted">{{ hint }}</p>
	</div>
</template>
