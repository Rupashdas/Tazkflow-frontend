<script setup>
import { TONES } from '@/lib/tones'

/** A project's coloured square with its first letter. The name is always written beside it. */
defineProps({ project: { type: Object, required: true } })
</script>

<template>
	<span
		class="flex size-11 shrink-0 items-center justify-center rounded-control text-[18px] font-extrabold"
		:class="[TONES[project.color].bg, TONES[project.color].fg]"
		aria-hidden="true"
	>
		{{ project.name.trim()[0]?.toUpperCase() }}
	</span>
</template>
