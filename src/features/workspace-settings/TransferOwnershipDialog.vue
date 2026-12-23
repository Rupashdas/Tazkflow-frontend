<script setup>
import { computed, ref, watch } from 'vue'
import { useQuery, useQueryClient } from '@tanstack/vue-query'
import { Search } from 'lucide-vue-next'
import SelectField from '@/ui/SelectField.vue'
import { api, endsSession, errorMessage } from '@/lib/api'
import { fill } from '@/lib/fill'
import { useDebounced } from '@/lib/useDebounced'
import { toast } from '@/lib/toast'
import { useAuthStore } from '@/stores/useAuthStore'
import DangerDialog from './DangerDialog.vue'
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

const { data: candidates, isFetching, isError, refetch } = useQuery({
	// Not under 'members': that prefix holds pages, and its optimistic updates would choke on this plain list.
	queryKey: computed(() => ['workspace', props.workspace.slug, 'member-candidates', { search: searched.value }]),
	enabled: open,
	// Nothing invalidates this key, so ask again on every opening: a member may have been removed meanwhile.
	staleTime: 0,
	queryFn: async () => {
		const params = { per_page: 20, status: 'active', search: searched.value || undefined }
		const { data } = await api.get('/api/members', { params })
		// Ownership can only go to another active member.
		return data.data.filter((member) => member.id !== auth.user?.id)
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
const noOne = computed(() => !isError.value && searched.value === '' && !isFetching.value && candidates.value?.length === 0)
const noMatch = computed(() => !isError.value && searched.value !== '' && !isFetching.value && candidates.value?.length === 0)

const error = ref('')
const saving = ref(false)

watch(open, (isOpen) => {
	if (!isOpen) return
	userId.value = ''
	chosen.value = null
	search.value = ''
	searchNow('')
	error.value = ''
})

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
	<DangerDialog
		v-model:open="open"
		:title="fill(copy.title, { name: workspace.name })"
		:body="copy.body"
		:confirm-text="workspace.slug"
		:type-label="fill(copy.confirmLabel, { slug: workspace.slug })"
		:confirm-label="copy.submit"
		:cancel-label="copy.cancel"
		:close-label="copy.close"
		:loading="saving"
		:error="error"
		:ready="userId !== ''"
		@confirm="transfer"
	>
		<p v-if="noOne" class="rounded-control bg-warning-soft px-4 py-3 text-[14px] text-warning-text" role="status">
			{{ copy.noOne }}
		</p>
		<div v-else>
			<!-- A visible label for sighted people; the search and the select carry their own labels. -->
			<p class="mb-2 text-[14px] font-semibold text-text" aria-hidden="true">{{ copy.member }}</p>
			<div class="flex flex-col gap-2.5">
				<div class="flex h-11 items-center gap-2.5 rounded-control border border-border-strong bg-surface px-4">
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
				<!-- type="button": this sits inside the dialog's form. -->
				<div v-if="isError" role="alert">
					<p class="text-[14px] text-danger-text">{{ copy.loadFailed }}</p>
					<button type="button" class="min-h-10 text-[15px] font-semibold text-accent-text" @click="refetch()">{{ copy.retry }}</button>
				</div>
				<p v-if="noMatch" class="text-[14px] text-muted" role="status">{{ fill(copy.noMatch, { search: searched }) }}</p>
			</div>
		</div>
	</DangerDialog>
</template>
