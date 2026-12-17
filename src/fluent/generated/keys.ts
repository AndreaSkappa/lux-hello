import '@servicenow/sdk/global'

declare global {
    namespace Now {
        namespace Internal {
            interface Keys extends KeysRegistry {
                explicit: {
                    'aiux-acl|experience:lux-console|read|allow_if||user_is_authenticated': {
                        table: 'sys_security_acl'
                        id: '296cc27504554de2a972400e53271bee'
                    }
                    'aiux-acl|experience:lux-hello|read|allow_if||user_is_authenticated': {
                        table: 'sys_security_acl'
                        id: '4c6b10e066ff4a15ae228cf21106b8f5'
                        deleted: true
                    }
                    'aiux-color-swatch|lux-console': {
                        table: 'sys_aix_color_swatch'
                        id: '09df1f67709741980021c0c4ea2fd12a'
                    }
                    'aiux-color-swatch|lux-hello': {
                        table: 'sys_aix_color_swatch'
                        id: '3266de56d283576363c84b5283f76754'
                        deleted: true
                    }
                    'aiux-dependency|action-dialogs.js': {
                        table: 'sys_aix_dependency'
                        id: 'a51e3755407c75f1ed9ad9ea34e7a27d'
                    }
                    'aiux-dependency|detail-panels.js': {
                        table: 'sys_aix_dependency'
                        id: '9ef69c0a6344244d6e26272afaff5552'
                    }
                    'aiux-dependency|forecast-chart.js': {
                        table: 'sys_aix_dependency'
                        id: '2dab38fda6cffcb55fe47c338df62024'
                    }
                    'aiux-dependency|global-filters.js': {
                        table: 'sys_aix_dependency'
                        id: '8be7240b82a4721190f0388185ce1610'
                    }
                    'aiux-dependency|selectors.js': {
                        table: 'sys_aix_dependency'
                        id: '47d64d814ef61bbd99090a330fc77911'
                    }
                    'aiux-dependency|stat-grid.js': {
                        table: 'sys_aix_dependency'
                        id: 'ec23188be9f98d3a95e7fd288b0c8a2a'
                    }
                    'aiux-dependency|status-badge.js': {
                        table: 'sys_aix_dependency'
                        id: '030550154a018c3eb1414e20274b8b41'
                    }
                    'aiux-experience-page-rel|x-dei-lux-hello-lux-hello-advisor-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '41391e1d60c60b9a4d70c490aaef16dc'
                    }
                    'aiux-experience-page-rel|x-dei-lux-hello-lux-hello-command-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: 'a1987961e4a834909ceadb4938681a35'
                    }
                    'aiux-experience-page-rel|x-dei-lux-hello-lux-hello-execution-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '5a58b528f9358bde4da3f74c1acdac63'
                    }
                    'aiux-experience-page-rel|x-dei-lux-hello-lux-hello-governance-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '72acc4894494c9f174cfee95ea8327d3'
                    }
                    'aiux-experience-page-rel|x-dei-lux-hello-lux-hello-handover-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: 'e0776645b1afcb1dee836f2d9919f50f'
                    }
                    'aiux-experience-page-rel|x-dei-lux-hello-lux-hello-home-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '02cb6c7a84b31f1ef3f16c13a2065b3b'
                        deleted: true
                    }
                    'aiux-experience-page-rel|x-dei-lux-hello-lux-hello-incidents-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '7f8083186d5023d86017c503961098bd'
                        deleted: true
                    }
                    'aiux-experience-page-rel|x-dei-lux-hello-lux-hello-monitoring-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: 'e70c1a8795684365ecf26129492c78fe'
                    }
                    'aiux-experience-page-rel|x-dei-lux-hello-lux-hello-predict-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '0924e4423cf926e2c3b4beec48a17633'
                    }
                    'aiux-experience-page-rel|x-dei-lux-hello-lux-hello-readiness-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '0c00012e4bea06e016dcbe84c4c54bfe'
                    }
                    'aiux-experience-page-rel|x-dei-lux-hello-lux-hello-risks-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: 'b21be1b789d835cb102d2c9633bfd1ea'
                    }
                    'aiux-experience-page-rel|x-dei-lux-hello-lux-hello-rootcause-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '502203cd40080a1b653bced5344a3781'
                    }
                    'aiux-experience-page-rel|x-dei-lux-hello-lux-hello-runbooks-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '0bd4eb589a58cf57194e1c6b2a703a0e'
                    }
                    'aiux-experience-page-rel|x-dei-lux-hello-lux-hello-scenarios-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: 'f2be7a0e85d7edb333c7e6e43c366206'
                    }
                    'aiux-experience-page-rel|x-dei-lux-hello-lux-hello-studio-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: 'eeffa6c7631e63286f91ab618dd53f0a'
                    }
                    'aiux-experience-prop|appHeadCss': {
                        table: 'sys_aix_experience_properties'
                        id: '1bbae47078e6acd7ada36e3ca38126f2'
                    }
                    'aiux-experience-prop|appPlatform': {
                        table: 'sys_aix_experience_properties'
                        id: '94cb24c48623ee6e4d1422c66fb5bb6a'
                    }
                    'aiux-experience-prop|appTailwindCss': {
                        table: 'sys_aix_experience_properties'
                        id: '3232e95486c2e7c3c443545fe408a3f7'
                    }
                    'aiux-experience|lux-console': {
                        table: 'sys_aix_experience'
                        id: '2ae8462dfef109d12abcd5de7fb11d24'
                    }
                    'aiux-experience|lux-hello': {
                        table: 'sys_aix_experience'
                        id: '07a152bbbc96c990b686cebdc9a63c0c'
                        deleted: true
                    }
                    'aiux-layout-widget|lifecycle': {
                        table: 'sys_aix_widget'
                        id: '0a9a7d1b9be5480ca641e86561c431dd'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-advisor-page|action-dialogs.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: 'a091ad141d29dc22b03f4a0b3d378c5b'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-advisor-page|detail-panels.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: 'a7bcb173892e413c49bf40b3399f2931'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-advisor-page|global-filters.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '96fe9efaf0c1b3c51dbab021ca155b46'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-advisor-page|selectors.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '996b77b02b68696dd1712cfb29705a33'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-advisor-page|stat-grid.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '303d4d03d30cececcc3dd2d3894ce3df'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-advisor-page|status-badge.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '9e8bf5ce1f187205ae23a04e7f871457'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-command-page|action-dialogs.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '37823e3aff6519fc890b60ec9869f3cf'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-command-page|detail-panels.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '45730044af6823f62148096563504146'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-command-page|global-filters.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '52e6bf152fb90103b124079d46f2bb7f'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-command-page|selectors.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '55d6ea66c2d4425a25e89bdfcd0ad97b'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-command-page|status-badge.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '89542e79ae77c45f90cfc8a938b2e3ee'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-execution-page|action-dialogs.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '6453351cb167fde5b6fece33ac2ca523'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-execution-page|detail-panels.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '6dfff854a40207887f44ada4619fcd6b'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-execution-page|global-filters.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '40f0737dab3a053afb8f3ec73eb4bab2'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-execution-page|selectors.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '273ef1a74afcb6276c75720586a7895c'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-execution-page|status-badge.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '5ae4d02e2d6a726bfe8a339d89829978'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-governance-page|action-dialogs.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '6538ccb731e6c2594ccc59aa359bc0ad'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-governance-page|detail-panels.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '4d50015e8f0f27fe58de74a0ac1c2c04'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-governance-page|global-filters.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '78fc302c2072eeb0087f3685d0474f09'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-governance-page|selectors.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '7861a32e641804f656294fda709c4247'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-governance-page|status-badge.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '637a4132ca6e1aa73b1ac3253890bb7e'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-handover-page|action-dialogs.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: 'e2180d00e1113fa2e410f48f9ccc4756'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-handover-page|detail-panels.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: 'aa6cdfbd91a1721d4f04ad8a53cc34bb'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-handover-page|global-filters.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '556db87da87abd78e1c5c37d58977840'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-handover-page|stat-grid.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '2943237ed20c132014f68ef2c698e62f'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-handover-page|status-badge.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '83aec904093c082a284c1fbd24082d65'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-monitoring-page|action-dialogs.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '8f2ac1410f9fba1d680ac00df7298def'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-monitoring-page|detail-panels.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '7ebc6c3115d257d2abe31da8f9c14ea6'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-monitoring-page|forecast-chart.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '864da4508aac75762019c103f0a2079e'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-monitoring-page|global-filters.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '2483d3d41d862ddb20b2084ef19e3e77'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-monitoring-page|selectors.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '424ebbfbc690a3111a62aee5e28b19c5'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-monitoring-page|status-badge.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '0514947e5265f043d0d3979d87cead32'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-predict-page|action-dialogs.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: 'ff8b7e1e3b732a6b3864c68dffba64e2'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-predict-page|detail-panels.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '4eaa752605c49e6c75938873bcd49344'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-predict-page|forecast-chart.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '3f23a6850cd9682258c0b26fb0a0d006'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-predict-page|global-filters.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '383f169b5182ad18f01090b427c3e5e0'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-predict-page|selectors.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: 'f4413f7dbf6e790ac7e32fbf3239d1ac'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-predict-page|status-badge.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: 'decbfa3b82c10f8333d4b4f2de55edb1'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-readiness-page|action-dialogs.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: 'e549db666b0e10c8fb68cdf8c4f50d0e'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-readiness-page|global-filters.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '44854e8275807194c6e6791faf712e3d'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-readiness-page|selectors.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '745c8b1fbffc1c4018e366104e4e0f53'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-readiness-page|stat-grid.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: 'd26905134507c22e74c3e026cdb52c29'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-risks-page|action-dialogs.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: 'a7ebd3f76dbd991392a001ae925a7137'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-risks-page|detail-panels.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '53bb49feee630e92c79aae8de936a212'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-risks-page|global-filters.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: 'b985fbc6279bb989973a048a478bec5a'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-risks-page|selectors.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '6d3cc2531e3484c01f52b89f09f1e1da'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-risks-page|status-badge.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: 'b7503af062e86f992a240b9d8c49f86b'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-rootcause-page|action-dialogs.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '323a49929d1cb37c476738fad72b57ca'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-rootcause-page|global-filters.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '5f2ea5d117286ea28c1688803c2408a8'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-rootcause-page|status-badge.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '567b9291e7b34731afc7683b136283cc'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-runbooks-page|action-dialogs.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '4ab28cbdb2c5d231d9d8847571c12819'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-runbooks-page|detail-panels.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: 'd8c59d11008d055473d73de0610cdb88'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-runbooks-page|global-filters.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: 'c50a99bbc2bcd98d964f4f4dbf2e96b2'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-runbooks-page|status-badge.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '372fcc57a114621ff46ca0df8d014673'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-scenarios-page|action-dialogs.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '034ad3b8d01e5bf2c5e96dbf5c28af05'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-studio-page|action-dialogs.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: '9b97ef669459d0e7860945223fbb7b1b'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-studio-page|global-filters.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: 'ad7770f51ce2032137eeaebbdd336fa8'
                    }
                    'aiux-m2m-widget-dep|x-dei-lux-hello-lux-hello-studio-page|status-badge.js': {
                        table: 'sys_aix_m2m_widget_dependency'
                        id: 'c517a7dff3df928e4b1253dbd52dde72'
                    }
                    'aiux-page-widget|x-dei-lux-hello-lux-hello-advisor-page': {
                        table: 'sys_aix_widget'
                        id: 'd728212cf0139e7e671d1752f8ba11a4'
                    }
                    'aiux-page-widget|x-dei-lux-hello-lux-hello-command-page': {
                        table: 'sys_aix_widget'
                        id: '5f67502a0a89b92c5defcc8052573051'
                    }
                    'aiux-page-widget|x-dei-lux-hello-lux-hello-execution-page': {
                        table: 'sys_aix_widget'
                        id: '2f7b360e1904f7cb03cdeb7db2cf54d2'
                    }
                    'aiux-page-widget|x-dei-lux-hello-lux-hello-governance-page': {
                        table: 'sys_aix_widget'
                        id: '2a8eec0b3117b581cc33d73f9a5a64c1'
                    }
                    'aiux-page-widget|x-dei-lux-hello-lux-hello-handover-page': {
                        table: 'sys_aix_widget'
                        id: '6f1f210496317c4dda387c1de440daaf'
                    }
                    'aiux-page-widget|x-dei-lux-hello-lux-hello-home-page': {
                        table: 'sys_aix_widget'
                        id: 'b88e4392d1d2717d53530af107cc7422'
                        deleted: true
                    }
                    'aiux-page-widget|x-dei-lux-hello-lux-hello-incidents-page': {
                        table: 'sys_aix_widget'
                        id: 'c2014fb50562cee126017d70f23815d1'
                        deleted: true
                    }
                    'aiux-page-widget|x-dei-lux-hello-lux-hello-monitoring-page': {
                        table: 'sys_aix_widget'
                        id: '48fc7515cbf7f3a7932ed15b836f3752'
                    }
                    'aiux-page-widget|x-dei-lux-hello-lux-hello-predict-page': {
                        table: 'sys_aix_widget'
                        id: '91f8f629a248d7b1095a097be7469c2c'
                    }
                    'aiux-page-widget|x-dei-lux-hello-lux-hello-readiness-page': {
                        table: 'sys_aix_widget'
                        id: '7243c4f97c92a32fa4591f40ae32d630'
                    }
                    'aiux-page-widget|x-dei-lux-hello-lux-hello-risks-page': {
                        table: 'sys_aix_widget'
                        id: '03883d5a0ea79c456fcdcd266254c9ba'
                    }
                    'aiux-page-widget|x-dei-lux-hello-lux-hello-rootcause-page': {
                        table: 'sys_aix_widget'
                        id: '8d5ae7c6c9c0df970f5098a1780929c9'
                    }
                    'aiux-page-widget|x-dei-lux-hello-lux-hello-runbooks-page': {
                        table: 'sys_aix_widget'
                        id: '8243b3cc193fc4d74768bd4e8e4ae6b2'
                    }
                    'aiux-page-widget|x-dei-lux-hello-lux-hello-scenarios-page': {
                        table: 'sys_aix_widget'
                        id: 'be858865e505573c9be02885a7ced3d9'
                    }
                    'aiux-page-widget|x-dei-lux-hello-lux-hello-studio-page': {
                        table: 'sys_aix_widget'
                        id: '3ef816123e51862a0fde9a6060789abb'
                    }
                    'aiux-page|x-dei-lux-hello-lux-hello-advisor-page': {
                        table: 'sys_aix_page'
                        id: '23875f576ef866cc720d1f257051a64a'
                    }
                    'aiux-page|x-dei-lux-hello-lux-hello-command-page': {
                        table: 'sys_aix_page'
                        id: 'd93455021a6d9d8e1c4f02a3c3938ab9'
                    }
                    'aiux-page|x-dei-lux-hello-lux-hello-execution-page': {
                        table: 'sys_aix_page'
                        id: '0bb89a639d05787add60db851021aea0'
                    }
                    'aiux-page|x-dei-lux-hello-lux-hello-governance-page': {
                        table: 'sys_aix_page'
                        id: 'eb6dd982acf99cf639f97962b4c3c61a'
                    }
                    'aiux-page|x-dei-lux-hello-lux-hello-handover-page': {
                        table: 'sys_aix_page'
                        id: '743a893c44bf346f37470276befbb790'
                    }
                    'aiux-page|x-dei-lux-hello-lux-hello-home-page': {
                        table: 'sys_aix_page'
                        id: '77a3ac6a5fd617c8082989bfc8a3b6e1'
                        deleted: true
                    }
                    'aiux-page|x-dei-lux-hello-lux-hello-incidents-page': {
                        table: 'sys_aix_page'
                        id: '09eab14f1bc260b2afd599a739a644e9'
                        deleted: true
                    }
                    'aiux-page|x-dei-lux-hello-lux-hello-monitoring-page': {
                        table: 'sys_aix_page'
                        id: 'd1f41f6b192d01ee93a6bccff32a0ead'
                    }
                    'aiux-page|x-dei-lux-hello-lux-hello-predict-page': {
                        table: 'sys_aix_page'
                        id: '46f8a61931af81e32204e470b2834e6a'
                    }
                    'aiux-page|x-dei-lux-hello-lux-hello-readiness-page': {
                        table: 'sys_aix_page'
                        id: 'b7e8c91452ceb3fac449bf9fd2fcc277'
                    }
                    'aiux-page|x-dei-lux-hello-lux-hello-risks-page': {
                        table: 'sys_aix_page'
                        id: '183430d06f2f1a2242d42341137ff229'
                    }
                    'aiux-page|x-dei-lux-hello-lux-hello-rootcause-page': {
                        table: 'sys_aix_page'
                        id: 'b775e65baa02a3094c68419ab582ddae'
                    }
                    'aiux-page|x-dei-lux-hello-lux-hello-runbooks-page': {
                        table: 'sys_aix_page'
                        id: '129e1065fd296d51e186738457aeaba3'
                    }
                    'aiux-page|x-dei-lux-hello-lux-hello-scenarios-page': {
                        table: 'sys_aix_page'
                        id: 'ecd95814abdf4e3df6241acca3746890'
                    }
                    'aiux-page|x-dei-lux-hello-lux-hello-studio-page': {
                        table: 'sys_aix_page'
                        id: '7665b89e571b9f62d9bce9889f74f5e2'
                    }
                    'aiux-project|x-dei-lux-hello-lux-hello': {
                        table: 'sys_aix_project'
                        id: 'fb53a30c1fed99daed623080b28993db'
                    }
                    'aiux-theme|lux-console': {
                        table: 'sys_aix_theme'
                        id: 'd5b94f2438d5ccfe6f8419cd87b4a385'
                    }
                    'aiux-theme|lux-hello': {
                        table: 'sys_aix_theme'
                        id: '35ce2da8c84d695d4386bc783c3872d7'
                        deleted: true
                    }
                    'aiux-widget|x-dei-lux-hello-lux-hello-hello-world': {
                        table: 'sys_aix_widget'
                        id: '22abcf08a1b1b6aa9bb8fe39b712df7a'
                    }
                    bom_json: {
                        table: 'sys_module'
                        id: 'eadfe6411ba24eedbbad41f1b5eda282'
                    }
                    'otto-chat-channel': {
                        table: 'sys_now_assist_deployment_channel'
                        id: '0d13124434024d27bc5e011c8578bea4'
                    }
                    package_json: {
                        table: 'sys_module'
                        id: '0987e605f6ab4357a73333c382ab3e04'
                    }
                    'sys-analytics-app|lux-console': {
                        table: 'sys_analytics_app'
                        id: '0b2d2298c98cfa609e590a7de4ac6488'
                    }
                    'sys-analytics-app|lux-hello': {
                        table: 'sys_analytics_app'
                        id: 'b66ce2425f7e83df7f7163656254fcfc'
                        deleted: true
                    }
                }
                composite: [
                    {
                        table: 'sn_glider_source_artifact'
                        id: '471118dca52c4e3987bb54828b4ead47'
                        key: {
                            name: 'aiux-source fb53a30c1fed99daed623080b28993db'
                        }
                    },
                    {
                        table: 'sn_glider_source_artifact_m2m'
                        id: '5dee9975af9a438b9fca2bf92b0a89a0'
                        key: {
                            application_file: 'fb53a30c1fed99daed623080b28993db'
                            source_artifact: '471118dca52c4e3987bb54828b4ead47'
                        }
                    },
                ]
            }
        }
    }
}
