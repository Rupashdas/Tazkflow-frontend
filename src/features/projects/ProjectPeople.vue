<script setup>
import { computed, ref } from 'vue'
import { UserPlus } from 'lucide-vue-next'
import Avatar from '@/ui/Avatar.vue'
import Button from '@/ui/Button.vue'
import AddPeopleDialog from './AddPeopleDialog.vue'
import { ROLE_LABELS } from './labels'
import { projectsCopy } from './copy'

const props = defineProps({ project: { type: Object, required: true } })
const copy = projectsCopy.people

const editable = computed(() => props.project.me.can_manage && !props.project.archived_at)
const addOpen = ref(false)
</script>

<template>
	<section class="rounded-card border border-border bg-surface p-7 shadow-card max-md:p-5">
		<div class="flex items-center justify-between gap-3">
			<h2 class="text-[20px] font-extrabold tracking-[-0.02em] text-text">{{ copy.title }}</h2>
			<Button v-if="editable" variant="secondary" @click="addOpen = true">
				<UserPlus class="size-[18px]" aria-hidden="true" />
				{{ copy.add }}
			</Button>
		</div>

		<ul class="mt-4 divide-y divide-divider">
			<li v-for="person in project.members" :key="person.id" class="flex items-center gap-3 py-3">
				<Avatar :name="person.name" :src="person.avatar" size="sm" />
				<div class="min-w-0 flex-1">
					<p class="truncate font-bold text-text">{{ person.name }}</p>
					<p v-if="person.title" class="truncate text-[14px] text-muted">{{ person.title }}</p>
				</div>
				<span class="text-[14px] text-secondary">{{ ROLE_LABELS[person.role].label }}</span>
			</li>
		</ul>

		<AddPeopleDialog v-model:open="addOpen" :project="project" />
	</section>
</template>
