Python files for "Learn OpenSim"

1. pip install opensim ezc3d scipy matplotlib requests ipykernel
2. Put these files into one folder, together with RajagopalLaiUhlrich2023.osim (Models/Rajagopal in the folder that
   comes with OpenSim, or github.com/opensim-org/opensim-models).
3. python fetch_example.py      downloads the two recordings (540 MB)
4. python run_example.py        all steps from the folder to the knee joint reaction force (3 to 12), about six
                                minutes, with one left stride for the muscle forces
   python run_example.py all    the same with all 14 left strides, about half an hour: the numbers of the guide

The other scripts repeat the comparisons in the deeper chapters. Each says at the top what it needs. Two need one more
model: stand_up.py needs squatToStand_3dof9musc.osim (GitHub, opensim-org/opensim-core, folder
Bindings/Java/Matlab/examples/Moco/exampleSquatToStand), sensitivity_example.py needs Rajagopal2016.osim (Models/Rajagopal).

check_sheet.csv is an empty table for your own checks in all steps.

The code is free to use and change (CC BY 4.0). It was written with AI assistance.

Source of the recordings: Scherpereel K, Molinaro D, Inan O, Shepherd M, Young A (2023). A human lower-limb
biomechanics and wearable sensors dataset during cyclic and non-cyclic activities. Scientific Data 10:924.
doi:10.1038/s41597-023-02840-6. Licence: CC BY 4.0. Participant AB09, trials static_2 and normal_walk_1.
