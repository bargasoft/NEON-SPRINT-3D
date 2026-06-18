using UnityEngine;

namespace NeonSprint.Visuals
{
    [DisallowMultipleComponent]
    public sealed class NitroVisualController : MonoBehaviour
    {
        [Header("Particles")]
        [SerializeField] private ParticleSystem[] exhaustParticles;
        [SerializeField] private ParticleSystem[] speedLineParticles;
        [SerializeField] private float exhaustRateMultiplier = 3.5f;
        [SerializeField] private float speedLineRateMultiplier = 2.2f;

        [Header("Emission")]
        [SerializeField] private Renderer[] emissiveRenderers;
        [SerializeField] private string emissionProperty = "_EmissionColor";
        [SerializeField] private Color nitroEmissionColor = new Color(0.15f, 0.75f, 1f, 1f);
        [SerializeField] private float maxEmissionIntensity = 5f;

        [Header("Lights")]
        [SerializeField] private Light[] nitroLights;
        [SerializeField] private float maxLightIntensity = 3f;

        [Header("Camera Hook")]
        [SerializeField] private ArcadeCameraVisualController cameraVisuals;

        [Header("Smoothing")]
        [SerializeField] private float activationSharpness = 9f;

        private readonly MaterialPropertyBlock propertyBlock = new MaterialPropertyBlock();
        private float targetIntensity;
        private float currentIntensity;

        public float CurrentIntensity => currentIntensity;

        public void SetNitroActive(bool active)
        {
            SetNitroIntensity(active ? 1f : 0f);
        }

        public void SetNitroIntensity(float intensity01)
        {
            targetIntensity = Mathf.Clamp01(intensity01);
        }

        private void Update()
        {
            float dt = Mathf.Max(Time.deltaTime, 0.0001f);
            currentIntensity = Mathf.Lerp(currentIntensity, targetIntensity, 1f - Mathf.Exp(-activationSharpness * dt));

            ApplyParticles(exhaustParticles, exhaustRateMultiplier, currentIntensity);
            ApplyParticles(speedLineParticles, speedLineRateMultiplier, currentIntensity);
            ApplyEmission(currentIntensity);
            ApplyLights(currentIntensity);

            if (cameraVisuals != null)
            {
                cameraVisuals.SetNitro(currentIntensity);
            }
        }

        private static void ApplyParticles(ParticleSystem[] particles, float multiplier, float intensity)
        {
            if (particles == null)
            {
                return;
            }

            for (int i = 0; i < particles.Length; i++)
            {
                ParticleSystem system = particles[i];
                if (system == null)
                {
                    continue;
                }

                ParticleSystem.EmissionModule emission = system.emission;
                emission.rateOverTimeMultiplier = Mathf.Lerp(0f, multiplier, intensity);

                if (intensity > 0.04f && !system.isPlaying)
                {
                    system.Play();
                }
                else if (intensity <= 0.01f && system.isPlaying)
                {
                    system.Stop(false, ParticleSystemStopBehavior.StopEmitting);
                }
            }
        }

        private void ApplyEmission(float intensity)
        {
            if (emissiveRenderers == null)
            {
                return;
            }

            Color color = nitroEmissionColor * (maxEmissionIntensity * intensity);
            for (int i = 0; i < emissiveRenderers.Length; i++)
            {
                Renderer targetRenderer = emissiveRenderers[i];
                if (targetRenderer == null)
                {
                    continue;
                }

                targetRenderer.GetPropertyBlock(propertyBlock);
                propertyBlock.SetColor(emissionProperty, color);
                targetRenderer.SetPropertyBlock(propertyBlock);
            }
        }

        private void ApplyLights(float intensity)
        {
            if (nitroLights == null)
            {
                return;
            }

            for (int i = 0; i < nitroLights.Length; i++)
            {
                Light nitroLight = nitroLights[i];
                if (nitroLight == null)
                {
                    continue;
                }

                nitroLight.enabled = intensity > 0.03f;
                nitroLight.intensity = maxLightIntensity * intensity;
            }
        }
    }
}
