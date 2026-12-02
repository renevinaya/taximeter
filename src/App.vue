<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { currencies, loadSettings, saveSettings } from './settings'

interface IRecord {
  start: number,
  end?: number
}

const settings = loadSettings()

const records = ref<IRecord[]>([])
const now = ref(Date.now())
const showCost = ref(settings.use_rate)
// v-model.number gives an empty string while the field is empty.
const hourlyRate = ref<number | string>(settings.hourly_rate)
const currency = ref(settings.currency)

const activeCount = computed(() => records.value.filter((r) => r.end === undefined).length)
const totalMs = computed(() => records.value.reduce((sum, r) => sum + ((r.end ?? now.value) - r.start), 0))
const rate = computed(() => typeof hourlyRate.value === 'number' && hourlyRate.value > 0 ? hourlyRate.value : 0)

const status = computed(() => activeCount.value ? 'running' : records.value.length ? 'paused' : 'ready')
const statusLabel = computed(() => ({ running: 'Running', paused: 'Paused', ready: 'Ready' })[status.value])

const pad = (n: number) => String(n).padStart(2, '0')
const timeText = computed(() => {
  const seconds = Math.floor(totalMs.value / 1000)
  return `${Math.floor(seconds / 3600)}:${pad(Math.floor(seconds % 3600 / 60))}:${pad(seconds % 60)}`
})

const money = computed(() => new Intl.NumberFormat(undefined, { style: 'currency', currency: currency.value }))
const rateMoney = computed(() => new Intl.NumberFormat(undefined, {
  style: 'currency', currency: currency.value, minimumFractionDigits: 0, maximumFractionDigits: 2
}))
const costText = computed(() => money.value.format(totalMs.value / 3_600_000 * rate.value))
const rateText = computed(() => rateMoney.value.format(rate.value))

const addPerson = () => {
  now.value = Date.now()
  records.value.push({ start: now.value })
}

// Stops the clock of the person who has been there longest.
const removePerson = () => {
  const record = records.value.find((r) => r.end === undefined)
  if (record) {
    record.end = Date.now()
  }
}

const reset = () => {
  records.value = []
}

let timer: number | undefined
onMounted(() => {
  timer = window.setInterval(() => {
    if (activeCount.value) {
      now.value = Date.now()
    }
  }, 200)
})
onUnmounted(() => window.clearInterval(timer))

watch([showCost, hourlyRate, currency], () => {
  settings.use_rate = showCost.value
  settings.currency = currency.value
  if (typeof hourlyRate.value === 'number' && Number.isFinite(hourlyRate.value) && hourlyRate.value >= 0) {
    settings.hourly_rate = hourlyRate.value
  }
  saveSettings(settings)
})
</script>

<template>
  <section class="box" aria-label="Meter">
    <div class="level is-mobile mb-4">
      <div class="level-left">
        <span class="tag is-medium is-rounded" :class="{ 'is-success': status === 'running' }">{{ statusLabel }}</span>
      </div>
      <div class="level-right">
        <div class="buttons has-addons" role="group" aria-label="Show">
          <button type="button" class="button is-rounded" :class="{ 'is-selected is-warning': !showCost }" :aria-pressed="!showCost" @click="showCost = false">Time</button>
          <button type="button" class="button is-rounded" :class="{ 'is-selected is-warning': showCost }" :aria-pressed="showCost" @click="showCost = true">Cost</button>
        </div>
      </div>
    </div>

    <div class="notification is-primary mb-4">
      <p class="is-size-7 is-uppercase has-text-weight-semibold mb-1">{{ showCost ? 'Cost so far' : 'Person time' }}</p>
      <p class="title is-1 is-size-2-mobile is-tabular">{{ showCost ? costText : timeText }}</p>
      <p class="subtitle is-5 is-tabular">{{ showCost ? `${timeText} person time` : `≈ ${costText} at ${rateText}/h` }}</p>
    </div>

    <div class="columns is-mobile is-vcentered">
      <div class="column is-narrow">
        <p class="title is-2 mb-0">{{ activeCount }}</p>
        <p class="has-text-grey">{{ activeCount === 1 ? 'person' : 'people' }} on the clock</p>
      </div>
      <div class="column">
        <div class="tags is-justify-content-flex-end" aria-hidden="true">
          <span v-for="(record, index) in records" :key="index" class="tag is-rounded" :class="{ 'is-warning': record.end === undefined }">{{ index + 1 }}</span>
        </div>
      </div>
    </div>

    <div class="columns is-mobile is-variable is-2">
      <div class="column">
        <button type="button" class="button is-danger is-medium is-fullwidth" aria-label="Remove a person" :disabled="activeCount === 0" @click="removePerson">
          <span class="icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M5 12h14" /></svg>
          </span>
          <span>Remove</span>
        </button>
      </div>
      <div class="column">
        <button type="button" class="button is-success is-medium is-fullwidth" @click="addPerson">
          <span class="icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
          </span>
          <span>Add person</span>
        </button>
      </div>
    </div>

    <label class="label" for="hourly-rate">Hourly rate</label>
    <div class="field is-grouped">
      <div class="control is-expanded">
        <div class="field has-addons">
          <div class="control is-expanded">
            <input id="hourly-rate" v-model.number="hourlyRate" class="input" type="number" min="0" step="5" inputmode="decimal">
          </div>
          <div class="control">
            <div class="select">
              <select v-model="currency" aria-label="Currency">
                <option v-for="c in currencies" :key="c" :value="c">{{ c }}</option>
              </select>
            </div>
          </div>
        </div>
      </div>
      <div class="control">
        <button type="button" class="button" :disabled="records.length === 0" @click="reset">Reset</button>
      </div>
    </div>
  </section>
</template>
