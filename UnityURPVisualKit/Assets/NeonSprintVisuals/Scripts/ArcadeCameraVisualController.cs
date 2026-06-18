using UnityEngine;

namespace NeonSprint.Visuals
{
    [DisallowMultipleComponent]
    public sealed class ArcadeCameraVisualController : MonoBehaviour
    {
        [Header("Target")]
        [SerializeField] private Transform target;
        [SerializeField] private Rigidbody targetRigidbody;

        [Header("Follow")]
        [SerializeField] private float followDistance = 7.2f;
        [SerializeField] private float followHeight = 2.35f;
        [SerializeField] private float lateralOffset = 0.6f;
        [SerializeField] private float lookAhead = 38f;
        [SerializeField] private float lookHeight = 0.85f;
        [SerializeField] private float maxVisualSpeed = 85f;
        [SerializeField] private float positionSmoothTime = 0.11f;
        [SerializeField] private float rotationSharpness = 10f;

        [Header("Lens")]
        [SerializeField] private Camera controlledCamera;
        [SerializeField] private float normalFov = 58f;
        [SerializeField] private float nitroFov = 72f;
        [SerializeField] private float airborneFovAdd = 3f;
        [SerializeField] private float fovSharpness = 7f;

        [Header("Arcade Feel")]
        [SerializeField] private float maxDriftRoll = 7f;
        [SerializeField] private float nitroDistanceAdd = 1.25f;
        [SerializeField] private float nitroHeightAdd = 0.18f;
        [SerializeField] private float collisionShakeDecay = 7f;
        [SerializeField] private float collisionShakePosition = 0.18f;
        [SerializeField] private float collisionShakeRoll = 2.2f;

        private Vector3 positionVelocity;
        private float nitro01;
        private float driftAmount;
        private float airborne01;
        private float shakeAmount;
        private float shakeSeed;

        public void BindTarget(Transform newTarget, Rigidbody newRigidbody = null)
        {
            target = newTarget;
            targetRigidbody = newRigidbody;
        }

        public void SetNitro(float intensity01)
        {
            nitro01 = Mathf.Clamp01(intensity01);
        }

        public void SetNitroActive(bool active)
        {
            SetNitro(active ? 1f : 0f);
        }

        public void SetDriftAmount(float signedAmount)
        {
            driftAmount = Mathf.Clamp(signedAmount, -1f, 1f);
        }

        public void SetAirborne(float intensity01)
        {
            airborne01 = Mathf.Clamp01(intensity01);
        }

        public void AddCollisionShake(float strength = 1f)
        {
            shakeAmount = Mathf.Max(shakeAmount, Mathf.Clamp01(strength));
            shakeSeed = Random.value * 1000f;
        }

        private void Reset()
        {
            controlledCamera = GetComponent<Camera>();
        }

        private void Awake()
        {
            if (controlledCamera == null)
            {
                controlledCamera = GetComponent<Camera>();
            }
        }

        private void LateUpdate()
        {
            if (target == null)
            {
                return;
            }

            float dt = Mathf.Max(Time.deltaTime, 0.0001f);
            float speed01 = GetSpeed01();
            float nitroDistance = nitro01 * nitroDistanceAdd;
            float distance = followDistance + speed01 * 0.9f + nitroDistance;
            float height = followHeight + speed01 * 0.32f + nitro01 * nitroHeightAdd + airborne01 * 0.85f;

            Vector3 desiredPosition =
                target.position -
                target.forward * distance +
                Vector3.up * height +
                target.right * lateralOffset;

            Vector3 lookTarget =
                target.position +
                target.forward * (lookAhead + speed01 * 18f + nitro01 * 12f) +
                Vector3.up * (lookHeight + airborne01 * 0.35f);

            float shake = shakeAmount * collisionShakePosition;
            if (shake > 0.001f)
            {
                desiredPosition += new Vector3(
                    Noise(shakeSeed, 0f) * shake,
                    Noise(shakeSeed, 11f) * shake * 0.55f,
                    Noise(shakeSeed, 23f) * shake
                );
            }

            transform.position = Vector3.SmoothDamp(
                transform.position,
                desiredPosition,
                ref positionVelocity,
                positionSmoothTime,
                Mathf.Infinity,
                dt
            );

            Quaternion lookRotation = Quaternion.LookRotation(lookTarget - transform.position, Vector3.up);
            float roll = -driftAmount * maxDriftRoll + Noise(shakeSeed, 37f) * shakeAmount * collisionShakeRoll;
            Quaternion rolledRotation = lookRotation * Quaternion.Euler(0f, 0f, roll);
            transform.rotation = Quaternion.Slerp(transform.rotation, rolledRotation, 1f - Mathf.Exp(-rotationSharpness * dt));

            if (controlledCamera != null)
            {
                float targetFov = Mathf.Lerp(normalFov, nitroFov, nitro01) + airborne01 * airborneFovAdd;
                controlledCamera.fieldOfView = Mathf.Lerp(controlledCamera.fieldOfView, targetFov, 1f - Mathf.Exp(-fovSharpness * dt));
            }

            shakeAmount = Mathf.MoveTowards(shakeAmount, 0f, collisionShakeDecay * dt);
        }

        private float GetSpeed01()
        {
            if (targetRigidbody == null)
            {
                return 0f;
            }

            return Mathf.Clamp01(targetRigidbody.velocity.magnitude / Mathf.Max(1f, maxVisualSpeed));
        }

        private static float Noise(float seed, float offset)
        {
            return Mathf.PerlinNoise(seed + offset, Time.time * 28f + offset) * 2f - 1f;
        }
    }
}
