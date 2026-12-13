using UnityEngine;

namespace LittleOlive.Player
{
    [RequireComponent(typeof(CharacterController))]
    public sealed class ThirdPersonRestaurantPlayer : MonoBehaviour
    {
        [Header("Camera")]
        [SerializeField] private Transform cameraPivot;
        [SerializeField] private Camera followCamera;
        [SerializeField] private float cameraDistance = 4.4f;
        [SerializeField] private float cameraHeight = 1.65f;
        [SerializeField, Range(0.05f, 1f)] private float cameraSmoothing = 0.2f;
        [SerializeField] private float mouseSensitivity = 2.2f;
        [SerializeField] private float touchSensitivity = 0.14f;

        [Header("Movement")]
        [SerializeField] private float walkSpeed = 3.2f;
        [SerializeField] private float runSpeed = 5.2f;
        [SerializeField] private float turnSpeed = 14f;
        [SerializeField] private float gravity = -20f;
        [SerializeField] private Animator animator;
        [SerializeField] private TouchMoveStick moveStick;
        [SerializeField] private TouchCameraDrag lookArea;
        [SerializeField] private RestaurantDayController restaurant;
        [SerializeField] private float interactionReach = 2.15f;

        private CharacterController characterController;
        private Vector3 verticalVelocity;
        private float yaw;
        private float pitch = 14f;
        private bool mobileRunHeld;

        public bool IsMoving { get; private set; }
        public event System.Action<string> InteractionFeedback;

        private void Awake()
        {
            characterController = GetComponent<CharacterController>();
            if (followCamera == null)
                followCamera = Camera.main;
            if (cameraPivot == null)
                cameraPivot = transform;
            if (animator == null)
                animator = GetComponentInChildren<Animator>();
            if (restaurant == null)
                restaurant = FindObjectOfType<RestaurantDayController>();

            yaw = transform.eulerAngles.y;
        }

        private void Update()
        {
            var input = ReadMoveInput();
            Move(input);
            UpdateCameraInput();
            UpdateAnimation(input);

            if (Input.GetKeyDown(KeyCode.E))
                InteractWithNearestGuest();
        }

        private void LateUpdate()
        {
            UpdateCameraTransform();
        }

        public void SetMobileRunHeld(bool held)
        {
            mobileRunHeld = held;
        }

        public void InteractWithNearestGuest()
        {
            if (restaurant == null)
            {
                InteractionFeedback?.Invoke("The restaurant service is not ready.");
                return;
            }

            var actor = restaurant.FindNearestWaitingGuest(transform.position, interactionReach);
            if (actor == null)
            {
                InteractionFeedback?.Invoke("Walk closer to a guest who has arrived.");
                return;
            }

            restaurant.StartCookingFor(actor);
        }

        private Vector2 ReadMoveInput()
        {
            var horizontal = Input.GetAxisRaw("Horizontal");
            var vertical = Input.GetAxisRaw("Vertical");
            var keyboard = Vector2.ClampMagnitude(new Vector2(horizontal, vertical), 1f);
            if (moveStick == null || moveStick.Value.sqrMagnitude < 0.01f)
                return keyboard;

            return moveStick.Value.sqrMagnitude > keyboard.sqrMagnitude ? moveStick.Value : keyboard;
        }

        private void Move(Vector2 input)
        {
            var cameraForward = followCamera != null ? followCamera.transform.forward : transform.forward;
            cameraForward.y = 0f;
            cameraForward.Normalize();

            var cameraRight = followCamera != null ? followCamera.transform.right : transform.right;
            cameraRight.y = 0f;
            cameraRight.Normalize();

            var direction = cameraForward * input.y + cameraRight * input.x;
            IsMoving = direction.sqrMagnitude > 0.0125f;
            var running = mobileRunHeld || Input.GetKey(KeyCode.LeftShift);

            if (IsMoving)
            {
                var targetRotation = Quaternion.LookRotation(direction.normalized, Vector3.up);
                transform.rotation = Quaternion.Slerp(
                    transform.rotation, targetRotation, turnSpeed * Time.deltaTime);
            }

            if (characterController.isGrounded && verticalVelocity.y < 0f)
                verticalVelocity.y = -2f;

            verticalVelocity.y += gravity * Time.deltaTime;
            var speed = running ? runSpeed : walkSpeed;
            characterController.Move((direction.normalized * speed + verticalVelocity) * Time.deltaTime);
        }

        private void UpdateCameraInput()
        {
            var look = lookArea != null ? lookArea.ConsumeDelta() * touchSensitivity : Vector2.zero;
            if (Input.GetMouseButton(1))
            {
                yaw += Input.GetAxis("Mouse X") * mouseSensitivity;
                pitch -= Input.GetAxis("Mouse Y") * mouseSensitivity;
            }

            yaw += look.x;
            pitch -= look.y;
            pitch = Mathf.Clamp(pitch, -8f, 38f);
        }

        private void UpdateCameraTransform()
        {
            if (followCamera == null)
                return;

            var orbit = Quaternion.Euler(pitch, yaw, 0f);
            var target = transform.position + Vector3.up * cameraHeight;
            var desiredPosition = target - orbit * Vector3.forward * cameraDistance;
            var smoothing = Mathf.Max(0.001f, cameraSmoothing);
            followCamera.transform.position = Vector3.Lerp(
                followCamera.transform.position, desiredPosition, 1f - Mathf.Exp(-Time.deltaTime / smoothing));
            followCamera.transform.rotation = orbit;
            followCamera.transform.LookAt(target);
        }

        private void UpdateAnimation(Vector2 input)
        {
            if (animator == null)
                return;

            var running = mobileRunHeld || Input.GetKey(KeyCode.LeftShift);
            animator.SetFloat("MoveSpeed", input.magnitude * (running ? 1f : 0.58f), 0.12f, Time.deltaTime);
            animator.SetBool("IsMoving", IsMoving);
        }
    }
}
