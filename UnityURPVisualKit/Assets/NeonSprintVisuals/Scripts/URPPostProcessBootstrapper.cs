using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace NeonSprint.Visuals
{
    [ExecuteAlways]
    [DisallowMultipleComponent]
    [RequireComponent(typeof(Volume))]
    public sealed class URPPostProcessBootstrapper : MonoBehaviour
    {
        [SerializeField] private bool applyOnReset = true;

        private void Reset()
        {
            if (applyOnReset)
            {
                ApplyPremiumArcadeDefaults();
            }
        }

        [ContextMenu("Apply Premium Arcade Defaults")]
        public void ApplyPremiumArcadeDefaults()
        {
            Volume volume = GetComponent<Volume>();
            volume.isGlobal = true;
            volume.priority = 10f;

            if (volume.profile == null)
            {
                volume.profile = ScriptableObject.CreateInstance<VolumeProfile>();
                volume.profile.name = "Runtime Premium Arcade Volume";
            }

            Bloom bloom = GetOrAdd<Bloom>(volume.profile);
            bloom.active = true;
            bloom.threshold.Override(1.08f);
            bloom.intensity.Override(0.62f);
            bloom.scatter.Override(0.66f);
            bloom.tint.Override(new Color(0.82f, 0.96f, 1f, 1f));

            ColorAdjustments color = GetOrAdd<ColorAdjustments>(volume.profile);
            color.active = true;
            color.postExposure.Override(0.05f);
            color.contrast.Override(12f);
            color.saturation.Override(12f);

            Vignette vignette = GetOrAdd<Vignette>(volume.profile);
            vignette.active = true;
            vignette.intensity.Override(0.22f);
            vignette.smoothness.Override(0.42f);

            MotionBlur motionBlur = GetOrAdd<MotionBlur>(volume.profile);
            motionBlur.active = false;
            motionBlur.intensity.Override(0.06f);
        }

        private static T GetOrAdd<T>(VolumeProfile profile) where T : VolumeComponent
        {
            if (!profile.TryGet(out T component))
            {
                component = profile.Add<T>(true);
            }

            return component;
        }
    }
}
