<script setup>
import { DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuPortal, DropdownMenuRoot, DropdownMenuTrigger } from 'reka-ui'
import { Check, MoreHorizontal } from 'lucide-vue-next'

/**
 * A "…" button with a short list of actions.
 *
 * The attributes are put on the button by hand: DropdownMenuRoot renders a
 * provider, not an element, so a class left to fall through would land nowhere.
 */
defineOptions({ inheritAttrs: false })

defineProps({
	label: { type: String, required: true }, // names the button for screen readers
	heading: { type: String, default: '' },
	/**
	 * [{ label, checked?, icon?, danger?, run }]. A checked item is the one you are already on, so
	 * it is offered as unavailable rather than left to be chosen: choosing it would
	 * do nothing, and a menu that closes having done nothing reads as broken.
	 */
	items: { type: Array, required: true }, // and icon? (a component), danger? (true)
})
</script>

<template>
	<DropdownMenuRoot>
		<DropdownMenuTrigger
			v-bind="$attrs"
			:aria-label="label"
			class="flex size-9 shrink-0 items-center justify-center rounded-nav text-muted hover:bg-surface-subtle hover:text-text data-[state=open]:bg-surface-subtle data-[state=open]:text-text"
		>
			<MoreHorizontal class="size-[18px]" aria-hidden="true" />
		</DropdownMenuTrigger>
		<DropdownMenuPortal>
			<!-- A card can sit near the bottom of a tall column, so the menu keeps clear
			     of the window edges and scrolls rather than running off the top. -->
			<DropdownMenuContent
				align="end"
				:side-offset="4"
				:collision-padding="16"
				class="z-50 max-h-[var(--reka-dropdown-menu-content-available-height)] min-w-[200px] overflow-y-auto rounded-control border border-border bg-surface p-1.5 shadow-popover"
			>
				<DropdownMenuLabel v-if="heading" class="px-3 pt-1.5 pb-1 text-[13px] font-bold text-muted">{{ heading }}</DropdownMenuLabel>
				<DropdownMenuItem
					v-for="item in items"
					:key="item.label"
					:disabled="item.checked"
					class="flex cursor-pointer items-center gap-2.5 rounded-nav px-3 py-2 text-[15px] font-semibold outline-none data-disabled:cursor-default"
					:class="item.danger ? 'text-danger-text data-highlighted:bg-danger-soft' : 'text-text data-highlighted:bg-surface-subtle'"
					@select="item.run()"
				>
					<component :is="item.icon" v-if="item.icon" class="size-[18px] opacity-75" aria-hidden="true" />
					<span class="min-w-0 flex-1 truncate">{{ item.label }}</span>
					<Check v-if="item.checked" class="size-4 text-accent-soft-text" aria-hidden="true" />
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenuPortal>
	</DropdownMenuRoot>
</template>
