import type { Hooks, PluginInput } from "@opencode-ai/plugin"

/**
 * Forces small_model = main model of the active provider, but ONLY for local Ollama.
 *
 * opencode's top-level `small_model` is a global string and cannot be scoped
 * per-provider via config. This plugin hooks `experimental.provider.small_model`
 * (same hook github-copilot uses) to inject the right model when the active
 * provider is `ollama`. For every other provider, the plugin does nothing and
 * opencode's normal small-model selection (cfg.small_model → auto-pick → main)
 * takes over.
 */
export const Plugin: (input: PluginInput) => Promise<Hooks> = async (_input) => {
  return {
    "experimental.provider.small_model": async (incoming, output) => {
      if (incoming.provider.id !== "ollama") return

      // ollama provider only exposes one model in this setup — look it up from
      // the already-registered provider.models map and hand it back as the
      // small model. Title generation will then run through Ollama end-to-end.
      const models = (incoming.provider as any).models as Record<string, unknown> | undefined
      if (!models) return

      const candidate =
        models["qwen3.5:9b"] ??
        // Fallback: any model whose id contains the keyword (defensive — current
        // provider only ships qwen3.5:9b, but if someone swaps the model ID
        // later we still want title generation to keep working).
        Object.values(models).find((m) => {
          const id = (m as any)?.api?.id ?? (m as any)?.id
          return typeof id === "string"
        })

      if (candidate) {
        output.model = candidate as any
      }
    },
  }
}