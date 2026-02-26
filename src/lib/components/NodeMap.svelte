<script lang="ts">
  import { onMount, onDestroy } from 'svelte';

  interface Props {
    latitude: number;
    longitude: number;
    altitude?: number | null;
    satsInView?: number | null;
    timestamp?: string | null;
  }

  let { latitude, longitude, altitude = null, satsInView = null, timestamp = null }: Props = $props();

  let mapEl: HTMLDivElement;
  let leafletMap: import('leaflet').Map | null = null;

  onMount(async () => {
    const L = (await import('leaflet')).default;

    leafletMap = L.map(mapEl, { zoomControl: true, scrollWheelZoom: true }).setView([latitude, longitude], 11);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors © <a href="https://carto.com/">CARTO</a>',
      maxZoom: 19,
      subdomains: 'abcd'
    }).addTo(leafletMap);

    const icon = L.divIcon({
      className: '',
      html: `<div style="
        width: 14px; height: 14px;
        background: var(--color-accent, #67EA94);
        border: 2px solid white;
        border-radius: 50%;
        box-shadow: 0 0 6px rgba(0,0,0,0.5);
      "></div>`,
      iconSize: [14, 14],
      iconAnchor: [7, 7]
    });

    L.marker([latitude, longitude], { icon }).addTo(leafletMap);
  });

  onDestroy(() => {
    leafletMap?.remove();
    leafletMap = null;
  });
</script>

<svelte:head>
  <link
    rel="stylesheet"
    href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
    integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY="
    crossorigin=""
  />
</svelte:head>

<div bind:this={mapEl} class="w-full h-full min-h-[240px] rounded-lg overflow-hidden z-0"></div>
