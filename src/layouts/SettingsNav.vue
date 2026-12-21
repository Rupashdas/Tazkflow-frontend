<script setup>
import { useNavGroups } from './useNavGroups'
import { layoutCopy } from './copy'

/** The settings pages, beside the folded main menu while a settings page is open. */
const copy = layoutCopy.topBar
const groups = useNavGroups()

const linkClass = 'flex h-10 items-center rounded-nav px-3 text-[15px] text-secondary hover:bg-border/60 hover:text-text'
const activeClass = 'bg-surface font-bold text-accent-text shadow-card hover:bg-surface hover:text-accent-text'
</script>

<template>
	<nav :aria-labelledby="'settings-nav-title'" class="flex flex-col gap-5">
		<h2 id="settings-nav-title" class="px-3 pt-2 text-[20px] font-extrabold tracking-[-0.02em] text-text">
			{{ copy.settings }}
		</h2>
		<div v-for="group in groups" :key="group.label">
			<p class="mb-1.5 truncate px-3 text-[13px] font-bold text-muted">{{ group.label }}</p>
			<ul class="flex flex-col gap-0.5">
				<li v-for="item in group.items" :key="item.to">
					<RouterLink :to="item.to" :class="linkClass" :active-class="activeClass">
						{{ item.label }}
					</RouterLink>
				</li>
			</ul>
		</div>
	</nav>
</template>
