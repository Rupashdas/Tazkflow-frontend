<script setup>
import { Check } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/useAuthStore'
import { onboardingCopy } from '@/features/onboarding/copy'

defineProps({ step: { type: Number, required: true } }) // 1, 2 or 3
const auth = useAuthStore()
const steps = Object.values(onboardingCopy.steps)
</script>

<template>
	<div class="min-h-screen bg-sidebar">
		<header class="flex h-[68px] items-center gap-3 border-b border-border bg-surface px-8">
			<div class="flex size-[34px] items-center justify-center rounded-[10px] bg-accent text-[16px] font-extrabold text-accent-contrast">
				T
			</div>
			<span class="text-[17px] font-extrabold text-text">Tazkflow</span>
			<span class="ml-auto flex items-center gap-3 text-[15px] text-secondary">
				<span class="size-[34px] rounded-full bg-surface-subtle" />
				{{ auth.user?.name }}
			</span>
		</header>

		<div class="flex justify-center px-6 py-13 max-md:py-8">
			<div class="w-full" :class="step === 2 ? 'max-w-[680px]' : 'max-w-[600px]'">
				<ol class="mb-8 flex items-center gap-3.5">
					<template v-for="(label, index) in steps" :key="label">
						<li v-if="index > 0" class="h-0.5 flex-1" :class="step > index ? 'bg-accent' : 'bg-border-strong'" aria-hidden="true" />
						<li class="flex items-center gap-2.5" :aria-current="step === index + 1 ? 'step' : undefined">
							<span
								class="flex size-[30px] items-center justify-center rounded-full text-[14px] font-bold"
								:class="[
									step === index + 1 ? 'bg-accent text-accent-contrast' : '',
									step > index + 1 ? 'bg-success-text text-page' : '',
									step < index + 1 ? 'border border-border-strong text-muted' : '',
								]"
							>
								<Check v-if="step > index + 1" class="size-4" aria-hidden="true" />
								<template v-else>{{ index + 1 }}</template>
							</span>
							<!-- On a phone three labels do not fit, so only the open step keeps its label. -->
							<span class="text-[15px]" :class="step === index + 1 ? 'font-semibold text-text' : 'text-muted max-md:sr-only'">{{ label }}</span>
						</li>
					</template>
				</ol>

				<div class="rounded-card border border-border bg-surface p-9 shadow-popover max-md:p-6">
					<slot />
				</div>
			</div>
		</div>
	</div>
</template>
