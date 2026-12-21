<script setup>
import { computed, ref, watch } from 'vue'
import { useQuery, useQueryClient } from '@tanstack/vue-query'
import { Search } from 'lucide-vue-next'
import Button from '@/ui/Button.vue'
import Dialog from '@/ui/Dialog.vue'
import SelectField from '@/ui/SelectField.vue'
import TextField from '@/ui/TextField.vue'
import { api, endsSession, errorMessage } from '@/lib/api'
import { fill } from '@/lib/fill'
import { useDebounced } from '@/lib/useDebounced'
import { toast } from '@/lib/toast'
import { useAuthStore } from '@/stores/useAuthStore'
import { generalCopy } from './copy'

const copy = generalCopy.transfer
const open = defineModel('open', { type: Boolean, default: false })
const props = defineProps({
	workspace: { type: Object, required: true }, // GET /workspace's data
})

const auth = useAuthStore()
const queryClient = useQueryClient()

// A workspace can have hundreds of members, so the list is searched, not loaded whole.
const search = ref('')
const { settled: searched, now: searchNow } = useDebounced(computed(() => search.value.trim()))

const { data: candidates, isFetching } = useQuery({
	queryKey: computed(() => ['workspace', props.workspace.slug, 'members', { candidates: searched.value }]),
	enabled: open,
	queryFn: async () => {
		const params = { per_page: 20, status: 'active', search: searched.value || undefined }
		const { data } = await api.get('/api/members', { params })
		// Ownership can only go to another active member.
		return data.data.filter((member) => member.id !== auth.user.id)
	},
})

const userId = ref('')
// Kept apart from the results, so a new search does not drop the person already chosen.
const chosen = ref(null)

const options = computed(() => {
	const list = (candidates.value ?? []).map((member) => ({ value: String(member.id), label: member.name, hint: member.email }))
	if (chosen.value && !list.some((option) => option.value === chosen.value.value)) list.unshift(chosen.value)
	return list
})

watch(userId, (id) => {
	chosen.value = options.value.find((option) => option.value === id) ?? null
})

// Nobody to hand it to at all — not just no match for the current search.
const noOne = computed(() => searched.value === '' && !isFetching.value && candidates.value?.length === 0)
const noMatch = computed(() => searched.value !== '' && !isFetching.value && candidates.value?.length === 0)
const typed = ref('')
const error = ref('')
const saving = ref(false)

watch(open, (isOpen) => {
	if (!isOpen) return
	userId.value = ''
	chosen.value = null
	search.value = ''
	searchNow('')
	typed.value = ''
	error.value = ''
})

const confirmed = computed(() => userId.value !== '' && typed.value.trim() === props.workspace.slug)

async function transfer() {
	saving.value = true
	error.value = ''
	try {
		const { data } = await api.post('/api/workspace/transfer-ownership', { user_id: Number(userId.value) })
		// "me" in the answer already says Admin, not owner.
		queryClient.setQueryData(['workspace', props.workspace.slug], data.data)
		queryClient.invalidateQueries({ queryKey: ['workspace', props.workspace.slug, 'members'] })
		queryClient.invalidateQueries({ queryKey: ['workspaces'] })
		open.value = false
		toast(fill(copy.done, { name: data.data.owner.name }))
	} catch (e) {
		if (!endsSession(e)) error.value = errorMessage(e, copy.failed)
	} finally {
		saving.value = false
	}
}
</script>

<template>
	<Dialog v-model:open="open" :title="fill(copy.title, { name: workspace.name })" :description="copy.body" :close-label="copy.close">
		<p
			v-if="noOne"
			class="mt-6 rounded-control bg-warning-soft px-4 py-3 text-[14px] text-warning-text"
			role="status"
		>
			{{ copy.noOne }}
		</p>

		<form v-else class="mt-6 flex flex-col gap-[22px]" @submit.prevent="confirmed && transfer()">
			<div>
				<!-- A visible label for sighted people; the search and the select carry their own labels. -->
				<p class="mb-2 text-[14px] font-semibold text-text" aria-hidden="true">{{ copy.member }}</p>
				<div class="flex flex-col gap-2.5">
					<div class="flex h-[50px] items-center gap-2.5 rounded-control border border-border-strong bg-surface px-4">
						<Search class="size-4 shrink-0 text-icon-muted" aria-hidden="true" />
						<input
							v-model="search"
							type="search"
							:placeholder="copy.search"
							:aria-label="copy.search"
							autocomplete="off"
							class="h-full min-w-0 flex-1 bg-transparent text-[16px] text-text outline-none placeholder:text-muted"
						/>
					</div>
					<SelectField v-model="userId" :options="options" :aria-label="copy.member" :placeholder="copy.choose" class="w-full" />
					<p v-if="noMatch" class="text-[14px] text-muted" role="status">{{ fill(copy.noMatch, { search: searched }) }}</p>
				</div>
			</div>

			<TextField v-model="typed" :label="fill(copy.confirmLabel, { slug: workspace.slug })" autocomplete="off" />

			<p v-if="error" class="rounded-control bg-danger-soft px-4 py-3 text-[14px] text-danger-text" role="alert">{{ error }}</p>

			<div class="flex justify-end gap-3">
				<Button variant="secondary" @click="open = false">{{ copy.cancel }}</Button>
				<Button type="submit" variant="danger" :loading="saving" :disabled="!confirmed">{{ copy.submit }}</Button>
			</div>
		</form>
	</Dialog>
</template>
