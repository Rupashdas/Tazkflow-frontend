<script setup>
import { TONES } from '@/lib/tones'
import { STATUSES } from './labels'

defineProps({ status: { type: String, required: true } })
</script>

<template>
	<span class="inline-flex h-6 items-center rounded-chip px-2 text-[13px] font-bold" :class="[TONES[STATUSES[status].tone].bg, TONES[STATUSES[status].tone].fg]">
		{{ STATUSES[status].label }}
	</span>
</template>
