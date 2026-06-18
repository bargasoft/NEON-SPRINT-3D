using System;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace NeonSprint.Visuals
{
    public enum VisualQualityTier
    {
        Low,
        Medium,
        High,
        Ultra
    }

    [Serializable]
    public sealed class VisualQualityProfile
    {
        public VisualQualityTier tier = VisualQualityTier.Medium;
        [Range(0.55f, 1.2f)] public float renderScale = 0.85f;
        public int targetFrameRate = 60;
        public bool hdr = true;
        public bool postProcessing = true;
        [Range(0f, 2f)] public float bloomIntensity = 0.55f;
        [Range(0f, 1f)] public float bloomScatter = 0.62f;
        [Range(0f, 1f)] public float vignetteIntensity = 0.22f;
        [Range(-100f, 100f)] public float saturation = 12f;
        [Range(-100f, 100f)] public float contrast = 10f;
        public bool motionBlur = false;
        [Range(0f, 1f)] public float motionBlurIntensity = 0.08f;
        public bool fastApproximateAntialiasing = true;
        public int msaaSamples = 2;
        public float shadowDistance = 45f;
        public int textureLimit = 0;
        public float lodBias = 1f;
        [Range(0.25f, 1f)] public float particleBudgetMultiplier = 0.75f;
        public bool reflectionProbeBlending = false;
    }

    [DisallowMultipleComponent]
    public sealed class MobileQualityProfileController : MonoBehaviour
    {
        [SerializeField] private UniversalRenderPipelineAsset urpAsset;
        [SerializeField] private Camera[] cameras;
        [SerializeField] private Volume globalVolume;
        [SerializeField] private VisualQualityTier defaultTier = VisualQualityTier.Medium;
        [SerializeField] private VisualQualityProfile low = new VisualQualityProfile
        {
            tier = VisualQualityTier.Low,
            renderScale = 0.68f,
            targetFrameRate = 30,
            hdr = false,
            bloomIntensity = 0.18f,
            bloomScatter = 0.42f,
            vignetteIntensity = 0.16f,
            saturation = 2f,
            contrast = 3f,
            motionBlur = false,
            msaaSamples = 1,
            shadowDistance = 22f,
            textureLimit = 1,
            lodBias = 0.7f,
            particleBudgetMultiplier = 0.4f,
            reflectionProbeBlending = false
        };

        [SerializeField] private VisualQualityProfile medium = new VisualQualityProfile
        {
            tier = VisualQualityTier.Medium,
            renderScale = 0.85f,
            targetFrameRate = 60,
            hdr = true,
            bloomIntensity = 0.45f,
            bloomScatter = 0.58f,
            vignetteIntensity = 0.2f,
            saturation = 8f,
            contrast = 8f,
            motionBlur = false,
            msaaSamples = 2,
            shadowDistance = 38f,
            textureLimit = 0,
            lodBias = 1f,
            particleBudgetMultiplier = 0.65f,
            reflectionProbeBlending = false
        };

        [SerializeField] private VisualQualityProfile high = new VisualQualityProfile
        {
            tier = VisualQualityTier.High,
            renderScale = 1f,
            targetFrameRate = 60,
            hdr = true,
            bloomIntensity = 0.72f,
            bloomScatter = 0.68f,
            vignetteIntensity = 0.23f,
            saturation = 12f,
            contrast = 12f,
            motionBlur = true,
            motionBlurIntensity = 0.06f,
            msaaSamples = 2,
            shadowDistance = 55f,
            textureLimit = 0,
            lodBias = 1.25f,
            particleBudgetMultiplier = 0.85f,
            reflectionProbeBlending = true
        };

        [SerializeField] private VisualQualityProfile ultra = new VisualQualityProfile
        {
            tier = VisualQualityTier.Ultra,
            renderScale = 1.08f,
            targetFrameRate = 60,
            hdr = true,
            bloomIntensity = 0.9f,
            bloomScatter = 0.76f,
            vignetteIntensity = 0.25f,
            saturation = 16f,
            contrast = 16f,
            motionBlur = true,
            motionBlurIntensity = 0.1f,
            msaaSamples = 4,
            shadowDistance = 70f,
            textureLimit = 0,
            lodBias = 1.55f,
            particleBudgetMultiplier = 1f,
            reflectionProbeBlending = true
        };

        public float ParticleBudgetMultiplier { get; private set; } = 0.75f;

        private void Awake()
        {
            ApplyTier(defaultTier);
        }

        [ContextMenu("Apply Low")]
        public void ApplyLow()
        {
            ApplyTier(VisualQualityTier.Low);
        }

        [ContextMenu("Apply Medium")]
        public void ApplyMedium()
        {
            ApplyTier(VisualQualityTier.Medium);
        }

        [ContextMenu("Apply High")]
        public void ApplyHigh()
        {
            ApplyTier(VisualQualityTier.High);
        }

        [ContextMenu("Apply Ultra")]
        public void ApplyUltra()
        {
            ApplyTier(VisualQualityTier.Ultra);
        }

        public void ApplyTier(VisualQualityTier tier)
        {
            ApplyProfile(GetProfile(tier));
        }

        private VisualQualityProfile GetProfile(VisualQualityTier tier)
        {
            switch (tier)
            {
                case VisualQualityTier.Low:
                    return low;
                case VisualQualityTier.High:
                    return high;
                case VisualQualityTier.Ultra:
                    return ultra;
                default:
                    return medium;
            }
        }

        private void ApplyProfile(VisualQualityProfile profile)
        {
            if (profile == null)
            {
                return;
            }

            Application.targetFrameRate = profile.targetFrameRate;
            QualitySettings.vSyncCount = 0;
            QualitySettings.shadowDistance = profile.shadowDistance;
            QualitySettings.masterTextureLimit = profile.textureLimit;
            QualitySettings.lodBias = profile.lodBias;
            QualitySettings.anisotropicFiltering = profile.tier >= VisualQualityTier.High
                ? AnisotropicFiltering.Enable
                : AnisotropicFiltering.Disable;

            if (urpAsset != null)
            {
                urpAsset.renderScale = profile.renderScale;
                urpAsset.supportsHDR = profile.hdr;
                urpAsset.msaaSampleCount = Mathf.Max(1, profile.msaaSamples);
                urpAsset.shadowDistance = profile.shadowDistance;
            }

            ApplyCameraSettings(profile);
            ApplyVolumeSettings(profile);
            ParticleBudgetMultiplier = profile.particleBudgetMultiplier;
        }

        private void ApplyCameraSettings(VisualQualityProfile profile)
        {
            if (cameras == null)
            {
                return;
            }

            for (int i = 0; i < cameras.Length; i++)
            {
                Camera targetCamera = cameras[i];
                if (targetCamera == null)
                {
                    continue;
                }

                targetCamera.allowHDR = profile.hdr;
                UniversalAdditionalCameraData cameraData = targetCamera.GetComponent<UniversalAdditionalCameraData>();
                if (cameraData == null)
                {
                    continue;
                }

                cameraData.renderPostProcessing = profile.postProcessing;
                cameraData.antialiasing = profile.fastApproximateAntialiasing
                    ? AntialiasingMode.FastApproximateAntialiasing
                    : AntialiasingMode.None;
            }
        }

        private void ApplyVolumeSettings(VisualQualityProfile profile)
        {
            if (globalVolume == null || globalVolume.profile == null)
            {
                return;
            }

            if (globalVolume.profile.TryGet(out Bloom bloom))
            {
                bloom.active = profile.postProcessing && profile.bloomIntensity > 0.001f;
                bloom.intensity.Override(profile.bloomIntensity);
                bloom.scatter.Override(profile.bloomScatter);
                bloom.threshold.Override(1.08f);
            }

            if (globalVolume.profile.TryGet(out Vignette vignette))
            {
                vignette.active = profile.postProcessing && profile.vignetteIntensity > 0.001f;
                vignette.intensity.Override(profile.vignetteIntensity);
                vignette.smoothness.Override(0.42f);
            }

            if (globalVolume.profile.TryGet(out ColorAdjustments colorAdjustments))
            {
                colorAdjustments.active = profile.postProcessing;
                colorAdjustments.saturation.Override(profile.saturation);
                colorAdjustments.contrast.Override(profile.contrast);
                colorAdjustments.postExposure.Override(0.05f);
            }

            if (globalVolume.profile.TryGet(out MotionBlur motionBlur))
            {
                motionBlur.active = profile.postProcessing && profile.motionBlur;
                motionBlur.intensity.Override(profile.motionBlurIntensity);
            }
        }
    }
}
