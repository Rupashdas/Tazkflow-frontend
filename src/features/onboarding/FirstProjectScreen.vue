<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import WizardLayout from '@/layouts/WizardLayout.vue'
import Button from '@/ui/Button.vue'
import TextField from '@/ui/TextField.vue'
import TonePicker from '@/ui/TonePicker.vue'
import { DEFAULT_PROJECT_COLOR, useCreateProject } from '@/features/projects/useCreateProject'
import { onboardingCopy } from './copy'

const copy = onboardingCopy.project
const route = useRoute()
const router = useRouter()

const name = ref('')
const color = ref(DEFAULT_PROJECT_COLOR)

// Replace, so Back from the project does not return to the finished wizard.
const { saving, errors, formError, create } = useCreateProject({
	failed: copy.failed,
	madeNotOpened: copy.madeNotOpened,
	nameRequired: copy.nameRequired,
	replace: true,
})

const finish = () => router.replace(`/${route.params.workspace}`)
</script>

<template>
	<WizardLayout :step="3">
		<h1 class="text-[32px] font-extrabold leading-[1.1] tracking-[-0.03em] text-text">{{ copy.title }}</h1>
		<p class="mt-2 text-secondary">{{ copy.subtitle }}</p>
		<form class="mt-7 flex flex-col gap-6" @submit.prevent="create({ name, color })">
			<p v-if="formError" class="rounded-control bg-danger-soft px-4 py-3 text-[14px] text-danger-text" role="alert">{{ formError }}</p>
			<TextField v-model="name" :label="copy.name" :hint="copy.nameHint" autocomplete="off" :error="errors.name" />
			<TonePicker v-model="color" :label="copy.color" />
			<div class="flex items-center justify-between gap-3.5 border-t border-divider pt-6.5">
				<Button variant="ghost" :disabled="saving" @click="finish()">{{ copy.later }}</Button>
				<Button type="submit" :loading="saving">{{ copy.submit }}</Button>
			</div>
		</form>
	</WizardLayout>
</template>
