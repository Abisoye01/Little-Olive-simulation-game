using System;
using System.Collections;
using System.Collections.Generic;
using LittleOlive.World;
using UnityEngine;

namespace LittleOlive.Restaurant
{
    public sealed class RestaurantDayController : MonoBehaviour
    {
        [Serializable]
        private sealed class GuestSeat
        {
            public Transform anchor;
            public Transform guestSpawn;
        }

        [Header("Simulation")]
        [SerializeField] private RestaurantCatalog catalog;
        [SerializeField] private float interactionCookTime = 2f;

        [Header("Character staging")]
        [SerializeField] private GameObject guestPrefab;
        [SerializeField] private Transform guestEntry;
        [SerializeField] private Transform player;
        [SerializeField] private List<GuestSeat> seats = new List<GuestSeat>();

        private readonly Dictionary<string, RestaurantGuestActor> guestActors =
            new Dictionary<string, RestaurantGuestActor>(StringComparer.Ordinal);

        private RestaurantSimulation simulation;
        private bool cooking;
        private string cookingGuestId;
        private Coroutine cookingRoutine;

        public RestaurantSimulation Simulation => simulation;
        public bool IsCooking => cooking;
        public event Action<string> Feedback;

        private void Awake()
        {
            if (catalog == null)
            {
                Debug.LogError("Assign a validated RestaurantCatalog before starting a shift.", this);
                enabled = false;
                return;
            }

            if (guestPrefab == null || guestEntry == null || seats.Count == 0 || player == null ||
                seats.Exists(seat => seat == null || seat.anchor == null))
            {
                Debug.LogError("Assign a guest prefab, entry, player, and a valid seating anchor for every seat.", this);
                enabled = false;
                return;
            }

            if (!guestPrefab.TryGetComponent<RestaurantGuestActor>(out _))
            {
                Debug.LogError("The assigned guest prefab must contain a root RestaurantGuestActor.", guestPrefab);
                enabled = false;
                return;
            }

            simulation = new RestaurantSimulation(catalog, new JsonFileRestaurantSaveStore(), Environment.TickCount);
            simulation.StateChanged += OnStateChanged;
        }

        private void Update()
        {
            if (simulation == null)
                return;

            simulation.UpdateGuestArrivals(DateTime.UtcNow);
            if (cooking && !simulation.State.doorsOpen)
                CancelCooking();
        }

        private void OnDestroy()
        {
            if (simulation != null)
                simulation.StateChanged -= OnStateChanged;
        }

        public RestaurantActionResult OpenShift()
        {
            var result = simulation.OpenForDay();
            if (result != RestaurantActionResult.Success)
            {
                Notify(result);
                return result;
            }

            SpawnShiftGuests();
            Notify(RestaurantActionResult.Success, "Doors open. Guests are walking in!");
            return result;
        }

        public RestaurantActionResult CloseShift()
        {
            if (cooking)
                return RestaurantActionResult.InvalidArgument;

            var result = simulation.CloseForDay();
            if (result == RestaurantActionResult.Success)
            {
                ClearGuestActors();
                Notify(result, $"Day wrapped up. Ready for day {simulation.State.day}.");
            }
            else
            {
                Notify(result);
            }

            return result;
        }

        public RestaurantActionResult BuyIngredients(string ingredientId)
        {
            var result = simulation.PurchaseMarketPack(ingredientId);
            Notify(result);
            return result;
        }

        public RestaurantActionResult UpgradeRestaurant()
        {
            var result = simulation.PurchaseDecor();
            Notify(result);
            return result;
        }

        public RestaurantActionResult HireSousChef()
        {
            var result = simulation.HireSousChef();
            Notify(result);
            return result;
        }

        public RestaurantActionResult SetRecipePrice(string recipeId, MenuPrice price)
        {
            var result = simulation.SetMenuPrice(recipeId, price);
            Notify(result);
            return result;
        }

        public RestaurantGuestActor FindNearestWaitingGuest(Vector3 position, float reach)
        {
            RestaurantGuestActor nearest = null;
            var bestDistanceSquared = reach * reach;
            foreach (var actor in guestActors.Values)
            {
                if (actor == null || !actor.HasArrived || actor.IsCookingForGuest)
                    continue;

                var distanceSquared = (actor.transform.position - position).sqrMagnitude;
                if (distanceSquared >= bestDistanceSquared)
                    continue;

                nearest = actor;
                bestDistanceSquared = distanceSquared;
            }

            return nearest;
        }

        public void StartCookingFor(RestaurantGuestActor actor)
        {
            if (cooking)
            {
                Feedback?.Invoke("Finish the current dish first.");
                return;
            }
            if (actor == null || !actor.HasArrived || !guestActors.ContainsKey(actor.OrderId))
            {
                Feedback?.Invoke("That guest is not ready to order yet.");
                return;
            }

            cooking = true;
            cookingGuestId = actor.OrderId;
            actor.SetCooking(true);
            cookingRoutine = StartCoroutine(CookDish(actor.OrderId));
        }

        private IEnumerator CookDish(string orderId)
        {
            yield return new WaitForSeconds(interactionCookTime);

            var result = simulation.ServeGuest(orderId, out var earnings);
            if (result == RestaurantActionResult.Success)
            {
                var finishedActor = GetActorById(orderId);
                guestActors.Remove(orderId);
                if (finishedActor != null)
                    Destroy(finishedActor.gameObject);
                Notify(result, $"Order served · +${earnings}");
            }
            else
            {
                Notify(result);
            }

            cooking = false;
            cookingGuestId = null;
            cookingRoutine = null;
        }

        private RestaurantGuestActor GetActorById(string id)
        {
            return guestActors.TryGetValue(id, out var actor) ? actor : null;
        }

        private void CancelCooking()
        {
            if (cookingRoutine != null)
                StopCoroutine(cookingRoutine);

            var actor = GetActorById(cookingGuestId);
            if (actor != null)
                actor.SetCooking(false);

            cooking = false;
            cookingGuestId = null;
            cookingRoutine = null;
        }

        private void SpawnShiftGuests()
        {
            for (var index = 0; index < simulation.State.orders.Count; index++)
            {
                var order = simulation.State.orders[index];
                var seat = seats[index % seats.Count];
                var spawn = seat.guestSpawn != null ? seat.guestSpawn : guestEntry;
                var guestObject = Instantiate(guestPrefab, spawn.position, spawn.rotation);
                if (!guestObject.TryGetComponent(out RestaurantGuestActor actor))
                {
                    Destroy(guestObject);
                    Debug.LogError("The assigned guest prefab must contain RestaurantGuestActor.", guestPrefab);
                    continue;
                }

                var arrivalDelay = Mathf.Max(0f, (float)((order.arrivalUtcTicks - DateTime.UtcNow.Ticks) /
                                                         (double)TimeSpan.TicksPerSecond));
                actor.Initialize(order, seat.anchor, player, arrivalDelay);
                guestActors.Add(order.id, actor);
            }
        }

        private void ClearGuestActors()
        {
            foreach (var actor in guestActors.Values)
            {
                if (actor != null)
                    Destroy(actor.gameObject);
            }

            guestActors.Clear();
        }

        private void OnStateChanged()
        {
            if (!simulation.State.doorsOpen)
                return;

            var arrived = simulation.State.orders.FindAll(order => order.hasArrived).Count;
            Feedback?.Invoke($"{arrived} guests have arrived · {simulation.State.guestsServedToday} served");
        }

        private void Notify(RestaurantActionResult result, string successMessage = null)
        {
            if (result == RestaurantActionResult.Success)
            {
                Feedback?.Invoke(successMessage ?? "Done.");
                return;
            }

            switch (result)
            {
                case RestaurantActionResult.InsufficientFunds:
                    Feedback?.Invoke("Not quite enough in the wallet yet.");
                    break;
                case RestaurantActionResult.IngredientUnavailable:
                    Feedback?.Invoke("Restock this recipe's ingredients before serving.");
                    break;
                case RestaurantActionResult.NoGuestsCanBeServed:
                    Feedback?.Invoke("Your pantry needs fresh ingredients before opening.");
                    break;
                case RestaurantActionResult.AlreadyPurchased:
                    Feedback?.Invoke("You already have this upgrade.");
                    break;
                case RestaurantActionResult.RestaurantAlreadyOpen:
                    Feedback?.Invoke("The restaurant is already open.");
                    break;
                case RestaurantActionResult.RestaurantClosed:
                    Feedback?.Invoke("Open the doors before starting service.");
                    break;
                case RestaurantActionResult.GuestNotArrived:
                    Feedback?.Invoke("This guest is still walking in.");
                    break;
                default:
                    Feedback?.Invoke("That action isn't available right now: " + result);
                    break;
            }
        }
    }
}
