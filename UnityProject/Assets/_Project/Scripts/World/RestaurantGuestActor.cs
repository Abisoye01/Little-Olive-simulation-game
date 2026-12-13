using LittleOlive.Restaurant;
using UnityEngine;

namespace LittleOlive.World
{
    public sealed class RestaurantGuestActor : MonoBehaviour
    {
        [SerializeField] private Animator animator;
        [SerializeField] private float walkSpeed = 1.7f;
        [SerializeField] private float turnSpeed = 7f;
        [SerializeField] private float arrivalDistance = 0.12f;

        private Transform player;
        private Transform seat;
        private GuestOrder order;
        private float orderTimeRemaining;
        private bool walking;

        public string OrderId => order == null ? string.Empty : order.id;
        public bool HasArrived => order != null && order.hasArrived && !walking;
        public bool IsCookingForGuest { get; private set; }
        public GuestOrder Order => order;

        public void Initialize(GuestOrder guestOrder, Transform exitSeat, Transform playerTransform, float walkInDelay)
        {
            order = guestOrder;
            seat = exitSeat;
            player = playerTransform;
            orderTimeRemaining = Mathf.Max(0f, walkInDelay);
            walking = orderTimeRemaining <= 0f;
            if (animator == null)
                animator = GetComponentInChildren<Animator>();

            SetWalkingAnimation(walking);
        }

        public void SetCooking(bool cooking)
        {
            IsCookingForGuest = cooking;
            if (animator != null)
            {
                animator.SetBool("IsWaiting", !cooking);
                animator.SetTrigger(cooking ? "OrderServed" : "OrderCooking");
            }
        }

        private void Update()
        {
            if (order == null || seat == null)
                return;

            if (!walking)
            {
                orderTimeRemaining -= Time.deltaTime;
                if (orderTimeRemaining <= 0f)
                {
                    walking = true;
                    SetWalkingAnimation(true);
                }
                return;
            }

            var destination = seat.position;
            destination.y = transform.position.y;
            var toSeat = destination - transform.position;
            if (toSeat.sqrMagnitude <= arrivalDistance * arrivalDistance)
            {
                walking = false;
                order.hasArrived = true;
                SetWalkingAnimation(false);
                FacePlayer();
                return;
            }

            var step = Mathf.Min(walkSpeed * Time.deltaTime, toSeat.magnitude);
            transform.position += toSeat.normalized * step;
            transform.rotation = Quaternion.Slerp(
                transform.rotation, Quaternion.LookRotation(toSeat.normalized, Vector3.up),
                1f - Mathf.Exp(-turnSpeed * Time.deltaTime));
            if (animator != null)
                animator.SetFloat("MoveSpeed", 0.55f);
        }

        private void FacePlayer()
        {
            if (player == null)
                return;

            var direction = player.position - transform.position;
            direction.y = 0f;
            if (direction.sqrMagnitude > 0.01f)
                transform.rotation = Quaternion.LookRotation(direction, Vector3.up);
        }

        private void SetWalkingAnimation(bool isWalking)
        {
            if (animator == null)
                return;

            animator.SetBool("IsMoving", isWalking);
            animator.SetBool("IsWaiting", !isWalking);
            animator.SetFloat("MoveSpeed", isWalking ? 0.55f : 0f);
        }
    }
}
