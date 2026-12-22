# Feet model

`right.obj` is the right foot and lower leg cut from the MakeHuman base mesh (`makehuman/data/3dobjs/base.obj` in https://github.com/makehumancommunity/makehuman), released under CC0 (public domain) in September 2020. It was cut below mid-shin, scaled and moved so the sole sits on y = 0 with the toes along +z, and the shin straightened above the ankle. It is mirrored in code for the left foot (components/FeetStage.tsx), which also smooths its normals.
