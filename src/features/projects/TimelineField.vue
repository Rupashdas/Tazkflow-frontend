<script setup>
// Lives here because projects is its only caller; with a second one it moves to src/ui/ and takes its strings as props.
import { computed, onBeforeUnmount, ref, useId } from 'vue'
import { parseDate } from '@internationalized/date'
import {
	DateRangePickerAnchor,
	DateRangePickerCalendar,
	DateRangePickerCell,
	DateRangePickerCellTrigger,
	DateRangePickerContent,
	DateRangePickerGrid,
	DateRangePickerGridBody,
	DateRangePickerGridHead,
	DateRangePickerGridRow,
	DateRangePickerHeadCell,
	DateRangePickerHeading,
	DateRangePickerNext,
	DateRangePickerPrev,
	DateRangePickerRoot,
	DateRangePickerTrigger,
} from 'reka-ui'
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-vue-next'
import { fill } from '@/lib/fill'
import { formatDay } from '@/lib/intl'
import { useAuthStore } from '@/stores/useAuthStore'
import { projectsCopy } from './copy'
import { isOngoing } from './labels'

/** A start and an end day as one span. Both are 'YYYY-MM-DD', or '' when not set. */
const start = defineModel('start', { type: String, default: '' })
const end = defineModel('end', { type: String, default: '' })

const props = defineProps({
	label: { type: String, required: true },
	error: { type: String, default: '' },
	// The status being edited, not the saved one: clearing the end date on a
	// project you are marking Completed must not call it ongoing.
	status: { type: String, default: '' },
})

const copy = projectsCopy.settings
const auth = useAuthStore()
const id = useId()

// parseDate throws on anything but a real day, and one bad row from the API
// must not blank the screen.
function toDay(value) {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? '')) return undefined
	try {
		return parseDate(value)
	} catch {
		return undefined
	}
}

const range = computed(() => ({ start: toDay(start.value), end: toDay(end.value) }))

function pick(value) {
	start.value = value?.start ? value.start.toString() : ''
	end.value = value?.end ? value.end.toString() : ''
}

const ongoing = computed(() => isOngoing({ start_date: start.value, end_date: end.value, status: props.status }))

// Controlled, so that choosing "no end date" can close the calendar.
const open = ref(false)
function makeOngoing() {
	end.value = ''
	open.value = false
}

// A range with the year on one end only reads as a mistake, so both always carry it.
const shown = (day) => formatDay(day.toString(), { withYear: true })

// Both ends count, so a span that starts and ends on one day is one day long.
const length = computed(() => {
	const { start: from, end: to } = range.value
	if (!from || !to || to.compare(from) < 0) return ''
	const days = to.compare(from) + 1
	return days === 1 ? copy.oneDay : fill(copy.days, { count: days })
})

// The preference is a day's name; Reka counts days as numbers from Sunday (0).
const weekStartsOn = computed(() => (auth.user?.preferences.week_start === 'sunday' ? 0 : 1))

// Two months do not fit on a phone. Matches Tailwind's `sm` breakpoint.
const wide = window.matchMedia('(min-width: 640px)')
const months = ref(wide.matches ? 2 : 1)
const resize = () => (months.value = wide.matches ? 2 : 1)
wide.addEventListener('change', resize)
onBeforeUnmount(() => wide.removeEventListener('change', resize))

// The clear button goes away with the dates, so focus moves to the field
// instead of falling back to the top of the page.
const box = ref(null)
function clearFromField() {
	box.value.querySelector('button').focus()
	pick()
}

// A range can run into the greyed days of the neighbouring month. Those stay
// unpainted, so a day is only shown as chosen once, in its own month.
const dayClass = [
	'flex size-9 cursor-pointer items-center justify-center rounded-chip text-[13px] font-semibold text-text',
	'hover:bg-surface-subtle data-[outside-view]:text-muted data-[outside-view]:opacity-45',
	'data-[today]:font-extrabold data-[today]:ring-[1.5px] data-[today]:ring-border-strong data-[today]:ring-inset',
	'[&[data-highlighted]:not([data-outside-view])]:rounded-none [&[data-highlighted]:not([data-outside-view])]:bg-accent-soft [&[data-highlighted]:not([data-outside-view])]:text-accent-soft-text',
	'[&[data-selected]:not([data-outside-view])]:rounded-none [&[data-selected]:not([data-outside-view])]:bg-accent-soft [&[data-selected]:not([data-outside-view])]:text-accent-soft-text',
	// Two attributes each, so the solid ends win over the soft days between.
	'[&[data-selected][data-selection-start]:not([data-outside-view])]:rounded-l-chip [&[data-selected][data-selection-start]:not([data-outside-view])]:bg-accent [&[data-selected][data-selection-start]:not([data-outside-view])]:font-extrabold [&[data-selected][data-selection-start]:not([data-outside-view])]:text-accent-contrast [&[data-selected][data-selection-start]:not([data-outside-view])]:ring-0',
	'[&[data-selected][data-selection-end]:not([data-outside-view])]:rounded-r-chip [&[data-selected][data-selection-end]:not([data-outside-view])]:bg-accent [&[data-selected][data-selection-end]:not([data-outside-view])]:font-extrabold [&[data-selected][data-selection-end]:not([data-outside-view])]:text-accent-contrast [&[data-selected][data-selection-end]:not([data-outside-view])]:ring-0',
]

const navClass = 'flex size-8 cursor-pointer items-center justify-center rounded-chip text-secondary hover:bg-surface-subtle'
const footerClass = 'cursor-pointer rounded-chip px-1 py-1 text-[13px] font-bold text-secondary hover:text-text'
</script>

<template>
	<div>
		<span :id="`${id}-label`" class="mb-2 block text-[14px] font-bold text-text">{{ label }}</span>

		<DateRangePickerRoot
			v-model:open="open"
			:model-value="range"
			locale="en"
			:week-starts-on="weekStartsOn"
			:number-of-months="months"
			paged-navigation
			@update:model-value="pick"
		>
			<!-- The calendar lines up with the whole box, not only the button in it. -->
			<DateRangePickerAnchor as-child>
				<div
					ref="box"
					class="flex h-11 w-full items-center rounded-control border bg-surface text-[16px] text-text"
					:class="[error ? 'border-danger' : open ? 'border-accent' : 'border-border-strong', open && 'ring-3 ring-accent-soft']"
				>
					<DateRangePickerTrigger
						:aria-labelledby="`${id}-label ${id}-value`"
						:aria-invalid="error ? 'true' : undefined"
						:aria-describedby="error ? `${id}-help` : undefined"
						class="flex h-full min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-control px-4 text-left"
					>
						<CalendarDays class="size-4 shrink-0 text-muted" aria-hidden="true" />
						<span :id="`${id}-value`" class="flex min-w-0 items-center gap-2 truncate">
							<span v-if="!range.start && !range.end" class="truncate text-muted">{{ copy.addDates }}</span>
							<template v-else>
								<span v-if="range.start">{{ shown(range.start) }}</span>
								<span v-else class="text-muted">{{ copy.noStart }}</span>
								<ArrowRight class="size-4 shrink-0 text-muted" aria-hidden="true" />
								<span class="sr-only">{{ copy.to }}</span>
								<span v-if="range.end">{{ shown(range.end) }}</span>
								<span v-else class="text-muted">{{ ongoing ? copy.ongoing : copy.noEnd }}</span>
							</template>
						</span>
					</DateRangePickerTrigger>

					<!-- Beside the trigger, not inside it: a press here never opens the calendar. -->
					<button
						v-if="start || end"
						type="button"
						:aria-label="copy.clearDates"
						class="mr-2 flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-chip text-muted hover:bg-surface-subtle hover:text-text"
						@click="clearFromField"
					>
						<X class="size-4" aria-hidden="true" />
					</button>
				</div>
			</DateRangePickerAnchor>

			<DateRangePickerContent
				align="end"
				:side-offset="6"
				:collision-padding="16"
				class="z-50 rounded-control border border-border bg-surface p-3.5 shadow-popover"
			>
				<DateRangePickerCalendar v-slot="{ weekDays, grid }" :calendar-label="label">
					<header class="mb-2.5 flex items-center justify-between gap-2">
						<DateRangePickerPrev :aria-label="copy.previousMonths" :class="navClass">
							<ChevronLeft class="size-4" aria-hidden="true" />
						</DateRangePickerPrev>
						<DateRangePickerHeading class="text-[14px] font-extrabold text-text" />
						<DateRangePickerNext :aria-label="copy.nextMonths" :class="navClass">
							<ChevronRight class="size-4" aria-hidden="true" />
						</DateRangePickerNext>
					</header>

					<div class="flex items-start gap-[18px]">
						<DateRangePickerGrid v-for="month in grid" :key="month.value.toString()" class="border-collapse">
							<DateRangePickerGridHead>
								<DateRangePickerGridRow>
									<!-- By position: the initials repeat (T, T and S, S). -->
									<DateRangePickerHeadCell v-for="(day, i) in weekDays" :key="i" class="h-7 p-0 text-[11px] font-extrabold text-muted">
										{{ day }}
									</DateRangePickerHeadCell>
								</DateRangePickerGridRow>
							</DateRangePickerGridHead>
							<DateRangePickerGridBody>
								<DateRangePickerGridRow v-for="(week, i) in month.rows" :key="i">
									<DateRangePickerCell v-for="day in week" :key="day.toString()" :date="day" class="px-0 py-px">
										<DateRangePickerCellTrigger :day="day" :month="month.value" :class="dayClass" />
									</DateRangePickerCell>
								</DateRangePickerGridRow>
							</DateRangePickerGridBody>
						</DateRangePickerGrid>
					</div>
				</DateRangePickerCalendar>

				<div class="mt-2.5 flex items-center justify-between gap-4 border-t border-divider pt-2.5">
					<span class="text-[13px] text-muted">{{ length }}</span>
					<div class="flex items-center gap-3">
						<button v-if="range.start" type="button" :class="footerClass" @click="makeOngoing">{{ copy.noEnd }}</button>
						<button type="button" :class="footerClass" @click="pick()">{{ copy.clear }}</button>
					</div>
				</div>
			</DateRangePickerContent>
		</DateRangePickerRoot>

		<p v-if="error" :id="`${id}-help`" class="mt-2 text-[14px] text-danger-text" role="alert">{{ error }}</p>
		<p v-if="length" class="mt-2 text-[13px] text-muted">{{ length }}</p>
	</div>
</template>
