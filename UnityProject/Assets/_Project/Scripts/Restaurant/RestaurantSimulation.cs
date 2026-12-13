using System;
using System.Collections.Generic;

namespace LittleOlive.Restaurant
{
    public enum RestaurantActionResult
    {
        Success,
        RestaurantClosed,
        RestaurantAlreadyOpen,
        GuestNotFound,
        GuestNotArrived,
        RecipeUnavailable,
        IngredientUnavailable,
        InsufficientFunds,
        AlreadyPurchased,
        NoGuestsCanBeServed,
        InvalidArgument
    }

    public sealed class RestaurantSimulation
    {
        private readonly RestaurantCatalog catalog;
        private readonly IRestaurantSaveStore saveStore;
        private readonly Random random;

        public RestaurantSaveData State { get; private set; }
        public event Action StateChanged;

        public RestaurantSimulation(RestaurantCatalog catalog, IRestaurantSaveStore saveStore, int randomSeed)
        {
            this.catalog = catalog ?? throw new ArgumentNullException(nameof(catalog));
            this.saveStore = saveStore ?? throw new ArgumentNullException(nameof(saveStore));

            var errors = catalog.Validate();
            if (errors.Count > 0)
                throw new ArgumentException("Restaurant catalog is invalid: " + string.Join(" ", errors), nameof(catalog));

            random = new Random(randomSeed);
            State = saveStore.TryLoad(out var existing) ? existing : RestaurantSaveData.NewGame(catalog);
            RepairSavedState();
            saveStore.Save(State);
        }

        public int GuestsPerDay => State.hasSousChef ? catalog.GuestsPerDay + 2 : catalog.GuestsPerDay;

        public RestaurantActionResult SetMenuPrice(string recipeId, MenuPrice price)
        {
            if (!Enum.IsDefined(typeof(MenuPrice), price) || !catalog.TryGetRecipe(recipeId, out _))
                return RestaurantActionResult.InvalidArgument;

            State.SetPrice(recipeId, price);
            Commit();
            return RestaurantActionResult.Success;
        }

        public RestaurantActionResult PurchaseMarketPack(string ingredientId)
        {
            if (!catalog.TryGetMarketIngredient(ingredientId, out var item))
                return RestaurantActionResult.InvalidArgument;
            if (State.wallet < item.PackPrice)
                return RestaurantActionResult.InsufficientFunds;

            State.wallet -= item.PackPrice;
            State.AddStock(ingredientId, item.PackSize);
            Commit();
            return RestaurantActionResult.Success;
        }

        public RestaurantActionResult OpenForDay()
        {
            if (State.doorsOpen)
                return RestaurantActionResult.RestaurantAlreadyOpen;

            var remaining = new Dictionary<string, int>();
            foreach (var ingredient in catalog.Market)
                remaining[ingredient.IngredientId] = State.GetStock(ingredient.IngredientId);

            var orders = new List<GuestOrder>();
            for (var guestIndex = 0; guestIndex < GuestsPerDay; guestIndex++)
            {
                var availableRecipes = new List<RecipeDefinition>();
                foreach (var recipe in catalog.Recipes)
                {
                    var canMake = true;
                    foreach (var requirement in recipe.Ingredients)
                    {
                        if (!remaining.TryGetValue(requirement.IngredientId, out var quantity) || quantity < requirement.Quantity)
                        {
                            canMake = false;
                            break;
                        }
                    }

                    if (canMake)
                        availableRecipes.Add(recipe);
                }

                if (availableRecipes.Count == 0)
                    break;

                var chosenRecipe = availableRecipes[random.Next(availableRecipes.Count)];
                foreach (var requirement in chosenRecipe.Ingredients)
                    remaining[requirement.IngredientId] -= requirement.Quantity;

                var delaySeconds = 1L + guestIndex * 3L;
                orders.Add(new GuestOrder
                {
                    id = Guid.NewGuid().ToString("N"),
                    guestName = catalog.GuestNames[random.Next(catalog.GuestNames.Count)],
                    recipeId = chosenRecipe.RecipeId,
                    hasArrived = false,
                    arrivalUtcTicks = DateTime.UtcNow.AddSeconds(delaySeconds).Ticks
                });
            }

            if (orders.Count == 0)
                return RestaurantActionResult.NoGuestsCanBeServed;

            State.orders.Clear();
            State.orders.AddRange(orders);
            State.guestsServedToday = 0;
            State.dailyRevenue = 0;
            State.goalRewardClaimed = false;
            State.doorsOpen = true;
            Commit();
            return RestaurantActionResult.Success;
        }

        public void UpdateGuestArrivals(DateTime utcNow)
        {
            if (!State.doorsOpen)
                return;

            var changed = false;
            foreach (var order in State.orders)
            {
                if (!order.hasArrived && utcNow.Ticks >= order.arrivalUtcTicks)
                {
                    order.hasArrived = true;
                    changed = true;
                }
            }

            if (changed)
                Commit();
        }

        public RestaurantActionResult ServeGuest(string orderId, out int earnings)
        {
            earnings = 0;
            if (!State.doorsOpen)
                return RestaurantActionResult.RestaurantClosed;

            var order = State.orders.Find(item => item.id == orderId);
            if (order == null)
                return RestaurantActionResult.GuestNotFound;
            if (!order.hasArrived)
                return RestaurantActionResult.GuestNotArrived;
            if (!catalog.TryGetRecipe(order.recipeId, out var recipe))
                return RestaurantActionResult.RecipeUnavailable;
            if (!State.CanMake(recipe))
                return RestaurantActionResult.IngredientUnavailable;

            State.TryMake(recipe);
            var price = CalculatePrice(recipe.BasePrice, State.GetPrice(recipe.RecipeId));
            var receivesPraise = random.NextDouble() < PraiseChance(State.GetPrice(recipe.RecipeId), State.decorated);
            earnings = price + (receivesPraise ? 2 : 0);

            State.wallet += earnings;
            State.dailyRevenue += earnings;
            State.guestsServedToday++;
            State.lifetimeGuestsServed++;
            if (receivesPraise)
                State.reputation++;

            State.orders.Remove(order);
            if (!State.goalRewardClaimed && State.guestsServedToday >= catalog.DailyGoal)
            {
                State.wallet += catalog.DailyGoalReward;
                State.goalRewardClaimed = true;
            }

            Commit();
            return RestaurantActionResult.Success;
        }

        public RestaurantActionResult PurchaseDecor()
        {
            if (State.decorated)
                return RestaurantActionResult.AlreadyPurchased;
            if (State.wallet < catalog.DecorCost)
                return RestaurantActionResult.InsufficientFunds;

            State.wallet -= catalog.DecorCost;
            State.decorated = true;
            State.reputation += 2;
            Commit();
            return RestaurantActionResult.Success;
        }

        public RestaurantActionResult HireSousChef()
        {
            if (State.hasSousChef)
                return RestaurantActionResult.AlreadyPurchased;
            if (State.wallet < catalog.SousChefCost)
                return RestaurantActionResult.InsufficientFunds;

            State.wallet -= catalog.SousChefCost;
            State.hasSousChef = true;
            State.reputation++;
            Commit();
            return RestaurantActionResult.Success;
        }

        public RestaurantActionResult CloseForDay()
        {
            if (!State.doorsOpen)
                return RestaurantActionResult.RestaurantClosed;

            State.orders.Clear();
            State.wallet += Math.Max(0, State.dailyRevenue * 8 / 100);
            State.day++;
            State.doorsOpen = false;
            State.guestsServedToday = 0;
            State.dailyRevenue = 0;
            State.goalRewardClaimed = false;
            Commit();
            return RestaurantActionResult.Success;
        }

        private static int CalculatePrice(int basePrice, MenuPrice price)
        {
            switch (price)
            {
                case MenuPrice.Cozy:
                    return basePrice * 85 / 100;
                case MenuPrice.Premium:
                    return basePrice * 125 / 100;
                default:
                    return basePrice;
            }
        }

        private static double PraiseChance(MenuPrice price, bool decorated)
        {
            var chance = price == MenuPrice.Premium ? 0.62 : 0.92;
            return Math.Min(0.99, chance + (decorated ? 0.04 : 0.0));
        }

        private void RepairSavedState()
        {
            if (State == null || State.pantry == null || State.menuPrices == null || State.orders == null)
                throw new InvalidOperationException("Restaurant save is missing required game data.");
            if (State.day < 1 || State.wallet < 0 || State.reputation < 0 ||
                State.lifetimeGuestsServed < 0 || State.guestsServedToday < 0 || State.dailyRevenue < 0)
                throw new InvalidOperationException("Restaurant save contains invalid economy or progress values.");

            foreach (var item in State.pantry)
            {
                if (item.quantity < 0)
                    throw new InvalidOperationException("Restaurant save contains negative pantry stock.");
            }

            State.orders.RemoveAll(order =>
                order == null || string.IsNullOrWhiteSpace(order.id) ||
                string.IsNullOrWhiteSpace(order.guestName) || string.IsNullOrWhiteSpace(order.recipeId));
            if (State.doorsOpen && State.orders.Count == 0)
                State.doorsOpen = false;
        }

        private void Commit()
        {
            saveStore.Save(State);
            StateChanged?.Invoke();
        }
    }
}
