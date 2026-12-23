<script setup>
import { TONES } from '@/lib/tones'

/** A project's coloured square with its first letter. The name is always written beside it. */
defineProps({
	project: { type: Object, required: true },
})
</script>

<template>
	<span
		class="flex shrink-0 items-center justify-center font-extrabold"
		:class="[TONES[project.color].bg, TONES[project.color].fg, 'size-11 rounded-control text-[18px]']"
		aria-hidden="true"
	>
		{{ project.name.trim()[0]?.toUpperCase() }}
	</span>
</template>
