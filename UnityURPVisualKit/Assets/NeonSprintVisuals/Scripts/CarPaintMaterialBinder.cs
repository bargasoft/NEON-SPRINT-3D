using UnityEngine;

namespace NeonSprint.Visuals
{
    [DisallowMultipleComponent]
    public sealed class CarPaintMaterialBinder : MonoBehaviour
    {
        [Header("Body")]
        [SerializeField] private Renderer[] bodyRenderers;
        [SerializeField] private Color bodyColor = new Color(0.08f, 0.95f, 0.25f, 1f);
        [SerializeField, Range(0f, 1f)] private float metallic = 0.82f;
        [SerializeField, Range(0f, 1f)] private float smoothness = 0.92f;
        [SerializeField, Range(0f, 1f)] private float clearCoat = 0.88f;
        [SerializeField, Range(0f, 1f)] private float clearCoatSmoothness = 0.96f;

        [Header("Glass")]
        [SerializeField] private Renderer[] glassRenderers;
        [SerializeField] private Color glassColor = new Color(0.03f, 0.13f, 0.19f, 0.62f);
        [SerializeField, Range(0f, 1f)] private float glassSmoothness = 0.94f;

        [Header("Rims")]
        [SerializeField] private Renderer[] rimRenderers;
        [SerializeField] private Color rimColor = new Color(0.72f, 0.78f, 0.82f, 1f);
        [SerializeField, Range(0f, 1f)] private float rimMetallic = 1f;
        [SerializeField, Range(0f, 1f)] private float rimSmoothness = 0.72f;

        [Header("Lights")]
        [SerializeField] private Renderer[] headlightRenderers;
        [SerializeField] private Renderer[] tailLightRenderers;
        [SerializeField] private Color headlightEmission = new Color(0.8f, 0.96f, 1f, 1f);
        [SerializeField] private Color tailLightEmission = new Color(1f, 0.05f, 0.02f, 1f);
        [SerializeField] private float lightEmissionIntensity = 3.5f;

        [Header("Editor")]
        [SerializeField] private bool applyOnValidate = true;

        private readonly MaterialPropertyBlock propertyBlock = new MaterialPropertyBlock();

        public void ApplyAll()
        {
            ApplyPaint(bodyRenderers, bodyColor, metallic, smoothness, clearCoat, clearCoatSmoothness);
            ApplyPaint(glassRenderers, glassColor, 0f, glassSmoothness, 0.2f, glassSmoothness);
            ApplyPaint(rimRenderers, rimColor, rimMetallic, rimSmoothness, 0f, 0f);
            ApplyEmission(headlightRenderers, headlightEmission, lightEmissionIntensity);
            ApplyEmission(tailLightRenderers, tailLightEmission, lightEmissionIntensity);
            EnableMaterialKeywords();
        }

        public void SetBodyColor(Color color)
        {
            bodyColor = color;
            ApplyPaint(bodyRenderers, bodyColor, metallic, smoothness, clearCoat, clearCoatSmoothness);
        }

        private void Awake()
        {
            ApplyAll();
        }

        private void OnValidate()
        {
            if (applyOnValidate)
            {
                ApplyAll();
            }
        }

        private void ApplyPaint(Renderer[] renderers, Color color, float metal, float smooth, float coat, float coatSmooth)
        {
            if (renderers == null)
            {
                return;
            }

            for (int i = 0; i < renderers.Length; i++)
            {
                Renderer targetRenderer = renderers[i];
                if (targetRenderer == null)
                {
                    continue;
                }

                targetRenderer.GetPropertyBlock(propertyBlock);
                propertyBlock.SetColor("_BaseColor", color);
                propertyBlock.SetFloat("_Metallic", metal);
                propertyBlock.SetFloat("_Smoothness", smooth);
                propertyBlock.SetFloat("_ClearCoatMask", coat);
                propertyBlock.SetFloat("_ClearCoatSmoothness", coatSmooth);
                targetRenderer.SetPropertyBlock(propertyBlock);
            }
        }

        private void ApplyEmission(Renderer[] renderers, Color color, float intensity)
        {
            if (renderers == null)
            {
                return;
            }

            Color emission = color * Mathf.Max(0f, intensity);
            for (int i = 0; i < renderers.Length; i++)
            {
                Renderer targetRenderer = renderers[i];
                if (targetRenderer == null)
                {
                    continue;
                }

                targetRenderer.GetPropertyBlock(propertyBlock);
                propertyBlock.SetColor("_EmissionColor", emission);
                targetRenderer.SetPropertyBlock(propertyBlock);
            }
        }

        private void EnableMaterialKeywords()
        {
            EnableKeywords(bodyRenderers);
            EnableKeywords(glassRenderers);
            EnableKeywords(rimRenderers);
            EnableKeywords(headlightRenderers);
            EnableKeywords(tailLightRenderers);
        }

        private static void EnableKeywords(Renderer[] renderers)
        {
            if (renderers == null)
            {
                return;
            }

            for (int i = 0; i < renderers.Length; i++)
            {
                Renderer targetRenderer = renderers[i];
                if (targetRenderer == null)
                {
                    continue;
                }

                Material[] materials = targetRenderer.sharedMaterials;
                for (int m = 0; m < materials.Length; m++)
                {
                    Material material = materials[m];
                    if (material == null)
                    {
                        continue;
                    }

                    material.EnableKeyword("_EMISSION");
                    material.EnableKeyword("_CLEARCOAT");
                }
            }
        }
    }
}
