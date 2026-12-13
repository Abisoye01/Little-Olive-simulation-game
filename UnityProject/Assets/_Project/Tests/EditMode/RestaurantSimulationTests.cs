using System;
using System.Collections.Generic;
using System.Reflection;
using NUnit.Framework;
using UnityEngine;

namespace LittleOlive.Restaurant.Tests
{
    public sealed class RestaurantSimulationTests
    {
        private readonly List<UnityEngine.Object> createdAssets = new List<UnityEngine.Object>();
        private RestaurantCatalog catalog;
        private MemorySaveStore saveStore;
        private RestaurantSimulation simulation;

        [SetUp]
        public void SetUp()
        {
            catalog = ScriptableObject.CreateInstance<RestaurantCatalog>();
            var recipe = ScriptableObject.CreateInstance<RecipeDefinition>();
            createdAssets.Add(catalog);
            createdAssets.Add(recipe);
            SetField(recipe, "recipeId", "garden-soup");
            SetField(recipe, "displayName", "Garden soup");
            SetField(recipe, "basePrice", 20);
            SetField(recipe, "ingredients", new List<RecipeIngredient>
            {
                CreateIngredient("tomato", 1),
                CreateIngredient("herb", 1)
            });

            var tomato = CreateMarketItem("tomato", "Tomatoes", 3, 10);
            var herbs = CreateMarketItem("herb", "Herbs", 3, 8);

            SetField(catalog, "startingWallet", 100);
            SetField(catalog, "guestsPerDay", 2);
            SetField(catalog, "dailyGoal", 2);
            SetField(catalog, "dailyGoalReward", 25);
            SetField(catalog, "decorCost", 30);
            SetField(catalog, "sousChefCost", 40);
            SetField(catalog, "guestNames", new List<string> { "Alex", "Sam" });
            SetField(catalog, "recipes", new List<RecipeDefinition> { recipe });
            SetField(catalog, "market", new List<MarketIngredient> { tomato, herbs });

            saveStore = new MemorySaveStore();
            simulation = new RestaurantSimulation(catalog, saveStore, randomSeed: 17);
            simulation.State.AddStock("tomato", 5);
            simulation.State.AddStock("herb", 5);
        }

        [TearDown]
        public void TearDown()
        {
            foreach (var asset in createdAssets)
                UnityEngine.Object.DestroyImmediate(asset);
            createdAssets.Clear();
        }

        [Test]
        public void OpenForDayReservesOnlyOrdersThatThePantryCanFulfill()
        {
            Assert.AreEqual(RestaurantActionResult.Success, simulation.OpenForDay());
            Assert.AreEqual(2, simulation.State.orders.Count);
            Assert.IsFalse(simulation.State.orders[0].hasArrived);
            Assert.AreEqual(5, simulation.State.GetStock("tomato"));
        }

        [Test]
        public void GuestsCannotBeServedBeforeTheyArrive()
        {
            Assert.AreEqual(RestaurantActionResult.Success, simulation.OpenForDay());
            var guestId = simulation.State.orders[0].id;

            var result = simulation.ServeGuest(guestId, out var earnings);

            Assert.AreEqual(RestaurantActionResult.GuestNotArrived, result);
            Assert.AreEqual(0, earnings);
            Assert.AreEqual(5, simulation.State.GetStock("tomato"));
            Assert.AreEqual(100, simulation.State.wallet);
        }

        [Test]
        public void ServingGuestsConsumesIngredientsAndAwardsTheDailyGoalOnce()
        {
            Assert.AreEqual(RestaurantActionResult.Success, simulation.OpenForDay());
            simulation.UpdateGuestArrivals(DateTime.UtcNow.AddMinutes(1));

            var firstGuest = simulation.State.orders[0].id;
            var secondGuest = simulation.State.orders[1].id;
            Assert.AreEqual(RestaurantActionResult.Success, simulation.ServeGuest(firstGuest, out _));
            Assert.IsFalse(simulation.State.goalRewardClaimed);
            Assert.AreEqual(RestaurantActionResult.Success, simulation.ServeGuest(secondGuest, out _));

            Assert.AreEqual(3, simulation.State.GetStock("tomato"));
            Assert.AreEqual(2, simulation.State.guestsServedToday);
            Assert.IsTrue(simulation.State.goalRewardClaimed);
            Assert.GreaterOrEqual(simulation.State.wallet, 165);
        }

        [Test]
        public void OpeningWithAnEmptyPantryDoesNotPartiallyOpenOrResetTheDay()
        {
            simulation.State.pantry.Clear();

            var result = simulation.OpenForDay();

            Assert.AreEqual(RestaurantActionResult.NoGuestsCanBeServed, result);
            Assert.IsFalse(simulation.State.doorsOpen);
            Assert.AreEqual(1, simulation.State.day);
            Assert.AreEqual(0, simulation.State.guestsServedToday);
        }

        [Test]
        public void MarketAndUpgradePurchasesRespectTheWallet()
        {
            simulation.State.wallet = 9;
            Assert.AreEqual(RestaurantActionResult.InsufficientFunds, simulation.PurchaseMarketPack("tomato"));
            Assert.AreEqual(5, simulation.State.GetStock("tomato"));

            simulation.State.wallet = 100;
            Assert.AreEqual(RestaurantActionResult.Success, simulation.PurchaseMarketPack("tomato"));
            Assert.AreEqual(8, simulation.State.GetStock("tomato"));
            Assert.AreEqual(90, simulation.State.wallet);
            Assert.AreEqual(RestaurantActionResult.Success, simulation.PurchaseDecor());
            Assert.IsTrue(simulation.State.decorated);
            Assert.AreEqual(RestaurantActionResult.AlreadyPurchased, simulation.PurchaseDecor());
        }

        private MarketIngredient CreateMarketItem(string id, string name, int packSize, int price)
        {
            var item = new MarketIngredient();
            SetField(item, "ingredientId", id);
            SetField(item, "displayName", name);
            SetField(item, "packSize", packSize);
            SetField(item, "packPrice", price);
            return item;
        }

        private static RecipeIngredient CreateIngredient(string id, int quantity)
        {
            var ingredient = new RecipeIngredient();
            SetField(ingredient, "ingredientId", id);
            SetField(ingredient, "quantity", quantity);
            return ingredient;
        }

        private static void SetField(object target, string fieldName, object value)
        {
            var field = target.GetType().GetField(fieldName, BindingFlags.Instance | BindingFlags.NonPublic);
            Assert.IsNotNull(field, "Expected serialized field: " + fieldName);
            field.SetValue(target, value);
        }

        private sealed class MemorySaveStore : IRestaurantSaveStore
        {
            public RestaurantSaveData SavedData { get; private set; }

            public bool TryLoad(out RestaurantSaveData save)
            {
                save = SavedData;
                return save != null;
            }

            public void Save(RestaurantSaveData save)
            {
                SavedData = save;
            }
        }
    }
}
