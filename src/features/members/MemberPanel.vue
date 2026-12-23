<script setup>
import { computed, nextTick, watch } from 'vue'
import { DialogContent, DialogOverlay, DialogRoot, DialogTitle } from 'reka-ui'
import { Check, Lock, Minus, X } from 'lucide-vue-next'
import Avatar from '@/ui/Avatar.vue'
import Button from '@/ui/Button.vue'
import SelectField from '@/ui/SelectField.vue'
import { fill } from '@/lib/fill'
import { formatDate } from '@/lib/intl'
import { useAuthStore } from '@/stores/useAuthStore'
import { useCapabilities } from '@/features/roles/queries'
import { roleTone } from '@/features/roles/tone'
import { membersCopy } from './copy'

/**
 * One member's details beside the list: their role, what that role allows,
 * and the actions the viewer may take. The list owns the actions; this only asks.
 * With no room beside the list (sheet) it is a modal dialog over it instead.
 */
defineOptions({ inheritAttrs: false })

const props = defineProps({
	member: { type: Object, required: true },
	role: { type: Object, default: null }, // the member's role with its capabilities, when roles.view allows it
	roleOptions: { type: Array, default: () => [] },
	roleEditable: { type: Boolean, default: false },
	manageable: { type: Boolean, default: false },
	changingRole: { type: Boolean, default: false },
	sheet: { type: Boolean, default: false },
})
const emit = defineEmits(['close', 'change-role', 'toggle-access', 'remove'])

const copy = membersCopy.panel
const listCopy = membersCopy.list
const auth = useAuthStore()
const { data: modules, isError: modulesFailed, refetch: retryModules } = useCapabilities()

const tone = computed(() => roleTone(props.member.role, props.member.is_owner))
const roleLabel = computed(() => (props.member.is_owner ? listCopy.owner : (props.member.role?.label ?? listCopy.noRole)))

const since = computed(() =>
	fill(copy.since, {
		status: props.member.is_active ? listCopy.active : listCopy.deactivated,
		date: formatDate(props.member.joined_at, auth.user?.preferences),
	}),
)

// Every capability there is, each marked as allowed or not for this role.
const abilities = computed(() => {
	if (!props.role || props.role.is_admin || !modules.value) return []
	return modules.value.flatMap((group) =>
		group.capabilities.map((capability) => ({ ...capability, yes: props.role.capabilities.includes(capability.name) })),
	)
})

// Focus moves to the panel when it opens or shows someone else, so a keyboard
// or screen reader user lands on what they asked to see.
// Turning into a sheet, or back, builds the panel anew, so it takes focus again.
let heading = null
const focusHeading = () => heading?.focus()
watch([() => props.member.id, () => props.sheet], () => nextTick(focusHeading), { immediate: true })

// Land on the name, not on the close button. Closing: the list says where focus goes.
const sheetAttrs = {
	as: 'section',
	'aria-describedby': undefined,
	onOpenAutoFocus: (event) => {
		event.preventDefault()
		focusHeading()
	},
	onCloseAutoFocus: (event) => event.preventDefault(),
}
</script>

<template>
	<DialogRoot :open="sheet" @update:open="(open) => open || emit('close')">
	<Teleport to="body" :disabled="!sheet">
	<!-- Under the z-50 of the dialogs it opens (Remove, the role list). -->
	<DialogOverlay v-if="sheet" class="fixed inset-0 z-40 bg-overlay" />
	<component
		:is="sheet ? DialogContent : 'section'"
		v-bind="sheet ? sheetAttrs : { 'aria-labelledby': `member-${member.id}-name` }"
		class="flex flex-col gap-5 bg-surface-raised p-5"
		:class="
			sheet
				? 'fixed inset-y-0 right-0 z-40 w-[min(380px,100vw)] overflow-y-auto shadow-popover'
				: 'sticky top-20 w-[340px] shrink-0 rounded-card'
		"
		@keydown.esc="sheet || emit('close')"
	>
		<div class="flex items-start justify-between">
			<Avatar :name="member.name" :src="member.avatar" size="lg" :tone="`${tone.bg} ${tone.fg}`" />
			<button
				type="button"
				:aria-label="copy.close"
				class="flex size-10 items-center justify-center rounded-nav bg-surface text-secondary shadow-card hover:text-text"
				@click="emit('close')"
			>
				<X class="size-4" aria-hidden="true" />
			</button>
		</div>

		<div class="min-w-0">
			<!-- In the sheet the name also titles the dialog. -->
			<component
				:is="sheet ? DialogTitle : 'h2'"
				v-bind="sheet ? { as: 'h2' } : { id: `member-${member.id}-name` }"
				:ref="(el) => (heading = el?.$el ?? el)"
				tabindex="-1"
				class="text-[22px] leading-tight font-extrabold tracking-[-0.02em] break-words text-text outline-none"
			>
				{{ member.name }}
			</component>
			<p class="mt-0.5 truncate text-[14px] text-secondary">{{ member.email }}</p>
			<p class="mt-0.5 text-[13px] text-muted">{{ since }}</p>
		</div>

		<div>
			<p class="mb-1.5 text-[14px] font-bold text-text">{{ copy.role }}</p>
			<SelectField
				v-if="roleEditable"
				:model-value="String(member.role?.id ?? '')"
				:options="roleOptions"
				:aria-label="fill(listCopy.roleLabel, { name: member.name })"
				:disabled="changingRole"
				class="w-full"
				@update:model-value="(roleId) => emit('change-role', roleId)"
			/>
			<p v-else class="flex items-center gap-2 rounded-control px-3.5 py-2.5 font-bold" :class="[tone.bg, tone.fg]">
				<Lock v-if="member.is_owner" class="size-4 shrink-0" aria-hidden="true" />
				{{ roleLabel }}
			</p>
			<p v-if="member.is_owner" class="mt-2 text-[14px] text-secondary">{{ copy.ownerNote }}</p>
		</div>

		<div v-if="!member.is_owner && (role || !member.role)" class="rounded-card bg-surface p-4 shadow-card">
			<p class="mb-2 text-[14px] font-bold text-text">{{ fill(copy.canDo, { role: roleLabel }) }}</p>
			<p v-if="!member.role" class="text-[14px] text-secondary">{{ copy.noRole }}</p>
			<p v-else-if="role.is_admin" class="text-[14px] text-secondary">{{ copy.adminAll }}</p>
			<!-- Without this the list is simply empty, which reads as "allowed nothing". -->
			<div v-else-if="modulesFailed" role="alert">
				<p class="text-[14px] text-secondary">{{ copy.permissionsFailed }}</p>
				<button type="button" class="min-h-10 text-[14px] font-semibold text-accent-text" @click="retryModules()">
					{{ copy.retry }}
				</button>
			</div>
			<ul v-else class="flex flex-col gap-2">
				<li
					v-for="ability in abilities"
					:key="ability.name"
					class="flex items-start gap-2.5 text-[14px]"
					:class="ability.yes ? 'text-text' : 'text-muted'"
				>
					<span
						class="mt-px flex size-[18px] shrink-0 items-center justify-center rounded-full"
						:class="ability.yes ? [tone.bg, tone.fg] : 'bg-surface-subtle text-muted'"
					>
						<Check v-if="ability.yes" class="size-3" stroke-width="3" aria-hidden="true" />
						<Minus v-else class="size-3" stroke-width="3" aria-hidden="true" />
					</span>
					<span>
						{{ ability.label }}
						<span class="sr-only">— {{ ability.yes ? copy.yes : copy.no }}</span>
					</span>
				</li>
			</ul>
		</div>

		<div v-if="manageable" class="flex gap-2">
			<Button variant="secondary" class="flex-1" @click="emit('toggle-access')">
				{{ member.is_active ? copy.deactivate : copy.activate }}
			</Button>
			<Button variant="secondary" class="flex-1 !text-danger-text hover:!bg-danger-soft" @click="emit('remove')">
				{{ copy.remove }}
			</Button>
		</div>
	</component>
	</Teleport>
	</DialogRoot>
</template>
