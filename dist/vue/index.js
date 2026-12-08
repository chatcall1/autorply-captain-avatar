import {
  createCaptainAvatar2
} from "../chunk-7409kscz.js";

// src/vue/index.ts
import { defineComponent, h, onBeforeUnmount, onMounted, ref, watch } from "vue";
var CaptainAvatarView = defineComponent({
  name: "CaptainAvatar",
  props: {
    state: { type: String, default: undefined },
    states: { type: Array, default: undefined },
    size: { type: Number, default: undefined },
    theme: { type: Object, default: undefined },
    speed: { type: Number, default: undefined },
    paused: { type: Boolean, default: undefined },
    interactive: { type: Boolean, default: undefined },
    floorShadow: { type: Boolean, default: undefined },
    seed: { type: Number, default: undefined },
    entrance: { type: Boolean, default: undefined },
    orbit: { type: Boolean, default: undefined },
    label: { type: String, default: undefined }
  },
  emits: {
    ready: () => true,
    unsupported: () => true,
    enterStart: () => true,
    enterEnd: () => true,
    stateChange: (_detail) => true,
    poke: () => true
  },
  setup(props, { expose, emit }) {
    const root = ref(null);
    const shown = ref(true);
    let avatar = null;
    const options = () => ({ ...props });
    onMounted(() => {
      if (!root.value)
        return;
      const a = createCaptainAvatar2(root.value, options());
      if (!a.supported) {
        shown.value = false;
        emit("unsupported");
        return;
      }
      a.on("ready", () => emit("ready"));
      a.on("unsupported", () => {
        shown.value = false;
        avatar = null;
        emit("unsupported");
      });
      a.on("enterstart", () => emit("enterStart"));
      a.on("enterend", () => emit("enterEnd"));
      a.on("statechange", (d) => emit("stateChange", d));
      a.on("poke", () => emit("poke"));
      avatar = a;
    });
    watch(() => ({ ...props }), () => avatar?.update(options()));
    onBeforeUnmount(() => {
      avatar?.destroy();
      avatar = null;
    });
    expose({ poke: () => avatar?.poke(), enter: () => avatar?.enter(), keyStroke: () => avatar?.keyStroke() });
    return () => shown.value ? h("span", { ref: root }) : null;
  }
});
export {
  CaptainAvatarView as CaptainAvatar,
  CaptainAvatarView
};
