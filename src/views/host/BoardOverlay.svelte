<script>
  // Brain Board in the 3D studio: everything is shown on the 3D screen itself. This is the same
  // line in words, for screen readers (the 3D picture is hidden from them).
  import { stripFor } from '../../lib/studio3d/boardtext.js';

  let { s } = $props();
</script>

<p class="line" role="status">{stripFor(s).text}</p>

<style>
  .line { position: absolute; width: 1px; height: 1px; margin: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
