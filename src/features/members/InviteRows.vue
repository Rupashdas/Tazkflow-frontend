<script setup>
import { useId } from 'vue'
import { Plus, X } from 'lucide-vue-next'
import SelectField from '@/ui/SelectField.vue'
import { membersCopy } from './copy'

const copy = membersCopy.inviteRows

/** form: reactive(useInviteForm(...)). roleOptions: [{ value, label, hint? }]. */
defineProps({
	form: { type: Object, required: true },
	roleOptions: { type: Array, required: true },
})

const id = useId()
</script>

<template>
	<div class="flex flex-col gap-4">
		<div v-for="(row, index) in form.rows" :key="index">
			<!-- On a phone: the address on its own line, the role and the remove button under it. -->
			<div class="flex items-start gap-3.5 max-md:flex-wrap">
				<input
					v-model="row.email"
					type="email"
					:placeholder="copy.emailPlaceholder"
					:aria-label="copy.emailLabel"
					autocomplete="off"
					class="h-11 min-w-0 flex-1 rounded-control border bg-surface px-4 text-[16px] text-text placeholder:text-muted max-md:basis-full"
					:class="row.error ? 'border-danger' : 'border-border-strong'"
					:aria-invalid="row.error ? 'true' : undefined"
					:aria-describedby="row.error ? `${id}-error-${index}` : undefined"
					@paste="form.onPaste($event, index)"
				/>

				<SelectField v-model="row.roleId" :options="roleOptions" :aria-label="copy.roleLabel" class="w-[184px] max-md:w-auto max-md:min-w-0 max-md:flex-1" />

				<button
					v-if="form.rows.length > 1"
					type="button"
					class="mt-[3px] flex size-11 shrink-0 items-center justify-center text-icon-muted hover:text-text max-md:mt-0"
					:aria-label="copy.remove"
					@click="form.rows.splice(index, 1)"
				>
					<X class="size-5" aria-hidden="true" />
				</button>
			</div>

			<input
				v-model="row.name"
				type="text"
				:placeholder="copy.namePlaceholder"
				:aria-label="copy.nameLabel"
				:aria-describedby="row.error ? `${id}-error-${index}` : undefined"
				autocomplete="off"
				maxlength="255"
				class="mt-2 h-11 w-full rounded-control border border-border-strong bg-surface px-4 text-[16px] text-text placeholder:text-muted"
			/>

			<p v-if="row.error" :id="`${id}-error-${index}`" class="mt-2 text-[14px] text-danger-text">{{ row.error }}</p>
		</div>

		<div class="flex flex-wrap items-center gap-4">
			<button type="button" class="flex min-h-10 items-center gap-1.5 text-[15px] font-semibold text-accent-text" @click="form.addRow()">
				<Plus class="size-4" aria-hidden="true" />
				{{ copy.add }}
			</button>
			<span class="text-[15px] text-muted">{{ copy.paste }}</span>
		</div>
	</div>
</template>
