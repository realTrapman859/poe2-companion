"""Adds the real biome list of each Atlas map (as listed on poe2way.com/atlas, game 1.0) to data/atlas-data.json,
and picks the main biome the app paints it on. Run: python atlas_biomes.py data/atlas-data.json"""
import json, sys
T = """Academy|Grass, Forest, Breach Stronghold, Island
Alpine Ridge|Ezomyte City, Mountain
Amphitheatre|Desert, Grass, Breach Stronghold, Island
Archives|Grass, Forest, Desert, Mountain, Island, Breach Stronghold
Arid Plains|Desert, Breach Stronghold
Ashlands|Desert, Island
Asylum|Grass, Forest, Swamp, Desert, Mountain, Island, Breach Stronghold
Augury|Grass, Swamp, Forest
Azmerian Ranges|Mountain, Forest
Backwash|Forest, Swamp, Island, Breach Stronghold
Bastille|Grass, Forest, Island, Breach Stronghold
Bazaar|Vaal City
Bloodwood|Forest, Island, Breach Stronghold
Blooming Field|Grass, Forest, Island
Bluff|Grass, Island
Burial Bog|Swamp, Breach Stronghold
Caldera|Water, Ocean, Island
Canyon|Mountain, Desert, Breach Stronghold
Castaway|Water, Ocean
Catacombs|Grass, Forest, Swamp, Desert, Mountain, Island, Breach Stronghold
Cenotes|Mountain, Swamp, Desert, Island
Channel|Faridun City, Desert
Chasm|Mountain, Water, Ocean, Island
Chateau|Forest, Desert, Island
Circuit|Desert, Grass, Island, Breach Stronghold
Cliffside|Water, Ocean, Island
Colony|Water, Ocean, Island
Confluence|Desert, Breach Stronghold
Creek|Forest, Island, Breach Stronghold
Crimson Shores|Water, Ocean
Crossing|Grass, Island
Crypt|Grass, Desert
Decay|Grass, Swamp, Forest, Island, Breach Stronghold
Deforestation|Forest, Island, Breach Stronghold
Derelict Mansion|Grass, Swamp, Forest
Deserted|Desert, Breach Stronghold
Digsite|Grass, Desert, Island, Breach Stronghold
Divine Heights|Mountain
Docks|Water, Grass, Ocean, Island
Domes|Grass, Breach Stronghold
Epitaph|Mountain, Grass, Forest
Flotsam|Grass, Forest, Water, Ocean, Island, Breach Stronghold
Forge|Mountain, Desert
Fortress|Desert, Island, Breach Stronghold
Frozen Falls|Mountain, Island
Greenhouse|Forest, Swamp
Grimhaven|Ezomyte City, Grass, Breach Stronghold
Headland|Faridun City, Desert, Mountain, Island, Breach Stronghold
Hidden Grotto|Grass, Swamp, Forest, Island
Hive|Desert, Breach Stronghold
Ice Cave|Mountain, Island
Inferno|Forest
Kingdom's Edge|Desert
Lofty Summit|Mountain, Island
Lost Towers|Forest, Island
Marooned|Water, Ocean
Marrow|Grass, Desert
Mesa|Faridun City, Desert
Mineshaft|Faridun City, Desert, Mountain, Island
Mire|Forest, Swamp, Island
Molten Vault|Vaal City, Mountain, Desert
Mortuary|Grass, Swamp
Necropolis|Ezomyte City, Forest, Breach Stronghold
Oasis|Faridun City, Desert, Island
Orbala's Crossing|Mountain, Desert
Ornate Chambers|Mountain, Desert
Outlands|Faridun City
Overgrown|Forest, Island, Breach Stronghold
Overlook|Grass, Forest, Breach Stronghold, Island
Penitentiary|Ezomyte City, Grass, Island, Breach Stronghold
Pit|Mountain, Desert, Island, Breach Stronghold, Faridun City
Plantation|Grass, Island, Breach Stronghold
Port|Water, Grass, Ocean, Island
Precipice|Mountain, Grass, Forest, Island
Ravine|Mountain, Forest, Island
Razed Fields|Grass, Island
Reservoir|Swamp, Forest, Island
Riverhold|Grass, Forest
Riverside|Forest, Breach Stronghold
Rockpools|Water, Ocean, Island
Rugosa|Water, Ocean
Rupture|Swamp, Island, Breach Stronghold
Rustbowl|Desert, Island, Breach Stronghold
Sacred Reservoir|Desert
Sanctuary|Desert, Island
Sandspit|Water, Ocean
Savannah|Grass, Desert, Island, Breach Stronghold
Sealed Vault|Mountain
Seepage|Grass, Swamp, Forest
Sinkhole|Water, Ocean
Sinking Spire|Vaal City, Swamp
Sinter Rift|Mountain, Desert, Island, Breach Stronghold
Slash|Forest, Island, Breach Stronghold
Slick|Grass, Desert, Breach Stronghold
Snowfall|Mountain, Island
Spider Woods|Forest, Island, Breach Stronghold
Spring|Desert, Breach Stronghold
Steaming Springs|Grass, Forest, Island, Breach Stronghold
Steppe|Grass, Island, Breach Stronghold
Stronghold|Water, Ocean
Suburb|Grass, Forest, Breach Stronghold, Island
Sulphuric Caverns|Swamp, Desert, Island, Breach Stronghold
Sump|Swamp, Island, Breach Stronghold
Sun Temple|Vaal City, Swamp
Swarm|Grass, Desert
The Assembly|Vaal City, Grass, Breach Stronghold
The Copper Citadel|Faridun City
The Ezomyte Megaliths|Grass, Forest, Island
The Fractured Lake|Water, Ocean
The Iron Citadel|Ezomyte City
The Jade Isles|Water, Ocean
The Monument|Grass, Swamp, Island
The Silent Cave|Mountain, Desert, Island
The Stone Citadel|Vaal City
The Viridian Wildwood|Forest, Swamp, Island
Trail|Forest, Island
Trenches|Forest, Swamp, Island
Untainted Paradise|Water, Ocean
Urban Park|Grass, Forest, Breach Stronghold
Vaal City|Vaal City, Swamp
Vaal Village|Vaal City, Swamp
Vaults of Kamasa|Vaal City
Wayward Isle|Water, Ocean
Wetlands|Swamp, Island, Breach Stronghold
Willow|Forest, Island, Breach Stronghold
Woodland|Forest, Island, Breach Stronghold"""
KEY = {'Grass': 'grass', 'Forest': 'forest', 'Swamp': 'swamp', 'Desert': 'desert', 'Mountain': 'mountain', 'Water': 'water', 'Ocean': 'water',
       'Ezomyte City': 'city', 'Faridun City': 'city', 'Vaal City': 'city'}
real = {l.split('|')[0]: [b.strip() for b in l.split('|')[1].split(',')] for l in T.splitlines()}
p = sys.argv[1]; d = json.load(open(p)); n = 0
for a in d['areas']:
    bl = real.get(a['name'])
    if not bl: continue
    a['biomes'] = bl
    main = next((KEY[b] for b in bl if b.endswith('City')), None) or next((KEY[b] for b in bl if b in KEY), a.get('biome'))
    a['biome'] = main; n += 1
d['biomeNote'] = "Biomes are the game's own biome lists for each map (as collected on poe2way.com). The game places maps differently for every player, so positions here are not your Atlas; use Match my game to line them up."
d['hubs'] = [  # league hubs and where they usually sit on the Atlas (vaalcore.com, single source)
    {'id': 'hub_breach', 'name': 'Monastery of the Keepers', 'content': 'Breach', 'dir': 'S', 'boss': 'Xesht, We That Are One'},
    {'id': 'hub_ritual', 'name': 'Caer Tarth', 'content': 'Ritual', 'dir': 'W', 'boss': 'The Bodach', 'area': 'MapUberBoss_Ritual'},
    {'id': 'hub_delirium', 'name': 'The Withered Willow', 'content': 'Delirium', 'dir': 'SW', 'boss': 'Tangmazu, the Raven Trickster', 'area': 'MapUberBoss_Delirium'},
    {'id': 'hub_abyss', 'name': 'The Well of Souls', 'content': 'Abyss', 'dir': 'E', 'boss': 'Vessel of Kulemak'},
    {'id': 'hub_vaal', 'name': "Atziri's Temple", 'content': 'Fate of the Vaal', 'dir': 'NE', 'boss': 'Atziri'},
    {'id': 'hub_expedition', 'name': 'Ruins of Kingsmarch', 'content': 'Runes of Aldur and Expedition', 'dir': 'SE', 'boss': 'Olroth, Origin of the Fall', 'area': 'MapUberBoss_FallenStar'}]
json.dump(d, open(p, 'w'), indent=0)
print('biomes set for', n, 'of', len(d['areas']))
